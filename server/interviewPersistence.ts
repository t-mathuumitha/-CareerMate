/**
 * Direct Cloud SQL (PostgreSQL via Drizzle) persistence layer for AI Mock Interview.
 *
 * - Keeps interview history and transcripts out of CareerMateStore memory.
 * - Strictly enforces `userId` ownership isolation on every query, update, and delete.
 * - Persists student answers BEFORE calling Gemini so responses are never lost on API failure.
 */
import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { mockInterviewQuestions, mockInterviews } from '../src/db/schema.ts';
import type { InterviewDifficulty, InterviewQuestionKind, InterviewType } from './interviewDomain.ts';

export type MockInterviewRow = typeof mockInterviews.$inferSelect;
export type MockInterviewQuestionRow = typeof mockInterviewQuestions.$inferSelect;

export async function findInterviewByIdempotencyKey(
  userId: number,
  idempotencyKey: string,
): Promise<MockInterviewRow | null> {
  const rows = await db
    .select()
    .from(mockInterviews)
    .where(and(eq(mockInterviews.userId, userId), eq(mockInterviews.idempotencyKey, idempotencyKey)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listInterviewsForUser(userId: number): Promise<MockInterviewRow[]> {
  return db
    .select()
    .from(mockInterviews)
    .where(eq(mockInterviews.userId, userId))
    .orderBy(desc(mockInterviews.createdAt), desc(mockInterviews.id))
    .limit(50);
}

export async function getInProgressInterviewForUser(userId: number): Promise<MockInterviewRow | null> {
  const rows = await db
    .select()
    .from(mockInterviews)
    .where(and(eq(mockInterviews.userId, userId), eq(mockInterviews.status, 'in_progress')))
    .orderBy(desc(mockInterviews.updatedAt), desc(mockInterviews.id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getLatestCompletedInterviewForUserRole(
  userId: number,
  careerRoleId: number,
): Promise<MockInterviewRow | null> {
  const rows = await db
    .select()
    .from(mockInterviews)
    .where(
      and(
        eq(mockInterviews.userId, userId),
        eq(mockInterviews.careerRoleId, careerRoleId),
        eq(mockInterviews.status, 'completed'),
      ),
    )
    .orderBy(desc(mockInterviews.completedAt), desc(mockInterviews.id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getInterviewWithQuestionsForUser(
  userId: number,
  interviewId: number,
): Promise<{ interview: MockInterviewRow; questions: MockInterviewQuestionRow[] } | null> {
  const rows = await db
    .select()
    .from(mockInterviews)
    .where(and(eq(mockInterviews.id, interviewId), eq(mockInterviews.userId, userId)))
    .limit(1);
  const interview = rows[0];
  if (!interview) return null;

  const questions = await db
    .select()
    .from(mockInterviewQuestions)
    .where(
      and(
        eq(mockInterviewQuestions.interviewId, interviewId),
        eq(mockInterviewQuestions.userId, userId),
      ),
    )
    .orderBy(asc(mockInterviewQuestions.questionOrder), asc(mockInterviewQuestions.id));

  return { interview, questions };
}

export async function createInterviewSession(params: {
  userId: number;
  careerRoleId: number;
  careerRoleTitle: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  questionCount: number;
  basedOnAttemptId: number | null;
  basedOnResumeAnalysisId: number | null;
  contextSummaryJson: Record<string, unknown>;
  idempotencyKey: string | null;
  maxFollowUps: number;
  modelUsed: string;
  questions: Array<{
    questionType: InterviewQuestionKind;
    targetSkillId: number | null;
    targetSkillName: string | null;
    competencyFocus: string;
    questionText: string;
  }>;
}): Promise<{ interview: MockInterviewRow; questions: MockInterviewQuestionRow[] }> {
  const nowIso = new Date().toISOString();
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(mockInterviews)
      .values({
        userId: params.userId,
        careerRoleId: params.careerRoleId,
        careerRoleTitle: params.careerRoleTitle,
        interviewType: params.interviewType,
        difficulty: params.difficulty,
        questionCount: params.questionCount,
        basedOnAttemptId: params.basedOnAttemptId,
        basedOnResumeAnalysisId: params.basedOnResumeAnalysisId,
        contextSummaryJson: params.contextSummaryJson,
        status: 'in_progress',
        idempotencyKey: params.idempotencyKey,
        currentQuestionIndex: 0,
        followUpsUsed: 0,
        maxFollowUps: params.maxFollowUps,
        modelUsed: params.modelUsed,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .returning();

    const interview = inserted[0];
    const qValues = params.questions.map((q, idx) => ({
      interviewId: interview.id,
      userId: params.userId,
      questionOrder: idx + 1,
      parentQuestionId: null,
      isFollowUp: false,
      questionType: q.questionType,
      targetSkillId: q.targetSkillId,
      targetSkillName: q.targetSkillName,
      competencyFocus: q.competencyFocus,
      questionText: q.questionText,
      answerStatus: 'unanswered' as const,
      createdAt: nowIso,
    }));

    const questions = await tx
      .insert(mockInterviewQuestions)
      .values(qValues)
      .returning();

    return { interview, questions };
  });
}

export async function saveStudentAnswerPendingEval(params: {
  userId: number;
  interviewId: number;
  questionId: number;
  studentAnswer: string;
}): Promise<MockInterviewQuestionRow | null> {
  const nowIso = new Date().toISOString();
  const updated = await db
    .update(mockInterviewQuestions)
    .set({
      studentAnswer: params.studentAnswer,
      answerStatus: 'pending_evaluation',
      answeredAt: nowIso,
    })
    .where(
      and(
        eq(mockInterviewQuestions.id, params.questionId),
        eq(mockInterviewQuestions.interviewId, params.interviewId),
        eq(mockInterviewQuestions.userId, params.userId),
      ),
    )
    .returning();
  return updated[0] ?? null;
}

export async function finalizeQuestionEvaluationAndOptionalFollowUp(params: {
  userId: number;
  interviewId: number;
  questionId: number;
  parentQuestionOrder: number;
  questionScore: number;
  criterionScoresJson: Record<string, unknown>;
  feedbackJson: Record<string, unknown>;
  nextCurrentIndex: number;
  followUp?: {
    questionType: InterviewQuestionKind;
    targetSkillId: number | null;
    targetSkillName: string | null;
    competencyFocus: string;
    questionText: string;
    followUpReason: string;
  } | null;
}): Promise<{
  evaluatedQuestion: MockInterviewQuestionRow;
  followUpQuestion: MockInterviewQuestionRow | null;
}> {
  const nowIso = new Date().toISOString();
  return db.transaction(async (tx) => {
    const updatedRows = await tx
      .update(mockInterviewQuestions)
      .set({
        answerStatus: 'evaluated',
        questionScore: params.questionScore,
        criterionScoresJson: params.criterionScoresJson,
        feedbackJson: params.feedbackJson,
        evaluatedAt: nowIso,
      })
      .where(
        and(
          eq(mockInterviewQuestions.id, params.questionId),
          eq(mockInterviewQuestions.interviewId, params.interviewId),
          eq(mockInterviewQuestions.userId, params.userId),
        ),
      )
      .returning();

    const evaluatedQuestion = updatedRows[0];
    let followUpQuestion: MockInterviewQuestionRow | null = null;

    if (params.followUp) {
      // Shift subsequent questions down by 1 so the adaptive follow-up sits right after its parent
      await tx
        .update(mockInterviewQuestions)
        .set({
          questionOrder: sql`${mockInterviewQuestions.questionOrder} + 1`,
        })
        .where(
          and(
            eq(mockInterviewQuestions.interviewId, params.interviewId),
            eq(mockInterviewQuestions.userId, params.userId),
            gte(mockInterviewQuestions.questionOrder, params.parentQuestionOrder + 1),
          ),
        );

      const inserted = await tx
        .insert(mockInterviewQuestions)
        .values({
          interviewId: params.interviewId,
          userId: params.userId,
          questionOrder: params.parentQuestionOrder + 1,
          parentQuestionId: params.questionId,
          isFollowUp: true,
          questionType: params.followUp.questionType,
          targetSkillId: params.followUp.targetSkillId,
          targetSkillName: params.followUp.targetSkillName,
          competencyFocus: params.followUp.competencyFocus,
          questionText: params.followUp.questionText,
          followUpReason: params.followUp.followUpReason,
          answerStatus: 'unanswered',
          createdAt: nowIso,
        })
        .returning();

      followUpQuestion = inserted[0] ?? null;

      await tx
        .update(mockInterviews)
        .set({
          followUpsUsed: sql`${mockInterviews.followUpsUsed} + 1`,
          currentQuestionIndex: params.nextCurrentIndex,
          updatedAt: nowIso,
        })
        .where(
          and(
            eq(mockInterviews.id, params.interviewId),
            eq(mockInterviews.userId, params.userId),
          ),
        );
    } else {
      await tx
        .update(mockInterviews)
        .set({
          currentQuestionIndex: params.nextCurrentIndex,
          updatedAt: nowIso,
        })
        .where(
          and(
            eq(mockInterviews.id, params.interviewId),
            eq(mockInterviews.userId, params.userId),
          ),
        );
    }

    return { evaluatedQuestion, followUpQuestion };
  });
}

export async function completeInterviewSession(params: {
  userId: number;
  interviewId: number;
  overallScore: number;
  technicalScore: number | null;
  communicationScore: number;
  problemSolvingScore: number | null;
  reportJson: Record<string, unknown>;
  roadmapAlignmentJson: Record<string, unknown>;
}): Promise<MockInterviewRow | null> {
  const nowIso = new Date().toISOString();
  const rows = await db
    .update(mockInterviews)
    .set({
      status: 'completed',
      overallScore: params.overallScore,
      technicalScore: params.technicalScore,
      communicationScore: params.communicationScore,
      problemSolvingScore: params.problemSolvingScore,
      reportJson: params.reportJson,
      roadmapAlignmentJson: params.roadmapAlignmentJson,
      completedAt: nowIso,
      updatedAt: nowIso,
    })
    .where(
      and(eq(mockInterviews.id, params.interviewId), eq(mockInterviews.userId, params.userId)),
    )
    .returning();
  return rows[0] ?? null;
}

export async function deleteInterviewForUser(
  userId: number,
  interviewId: number,
): Promise<boolean> {
  const deleted = await db
    .delete(mockInterviews)
    .where(and(eq(mockInterviews.id, interviewId), eq(mockInterviews.userId, userId)))
    .returning({ id: mockInterviews.id });
  return deleted.length > 0;
}
