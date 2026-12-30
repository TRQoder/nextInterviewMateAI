import cacheStore from "../../cache.js";
import graph from "../graph/graph.js";
import Interview from "../models/interview.model.js";

export const startInterview = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { type, role, useResume = false, resume = {} } = req.body;

    if (
      !["hr", "technical"].includes(type) ||
      typeof role !== "string" ||
      !role.trim() ||
      role.length > 160
    ) {
      return res.status(400).json({
        success: false,
        message: "Interview type and role are required",
      });
    }

    const result = await graph.invoke({
      action: "start",
      role,
      type,
      useResume,
      resume,
    });

    const source = result.questions?.questions ?? result.questions;
    const questions = Array.isArray(source)
      ? source
          .filter((q) => typeof q?.question === "string" && q.question.trim())
          .map((q) => ({
            question: q.question.trim(),
            difficulty: ["easy", "medium", "hard"].includes(
              q.difficulty?.toLowerCase?.(),
            )
              ? q.difficulty.toLowerCase()
              : "medium",
            timer: Math.max(
              60,
              Math.min(900, Math.round(Number(q.timer) || 60)),
            ),
          }))
      : [];

    if (!questions || questions.length === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to generate interview questions",
      });
    }

    const interview = await Interview.create({
      userId,

      type,

      role,

      useResume,

      questions,

      currentQuestion: 0,

      status: "in-progress",
    });

    await cacheStore.del(`overview:v2:${userId}`).catch(() => {});

    return res.status(200).json({
      success: true,

      interviewId: interview._id,

      currentQuestion: 0,

      totalQuestions: interview.questions.length,

      question: interview.questions[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

export const submitAnswer = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { interviewId, answer } = req.body;
    if (typeof answer !== "string" || !answer.trim() || !interviewId)
      return res.status(400).json({ message: "Missing answer or interview" });

    if (
      typeof interviewId !== "string" ||
      !/^[a-f0-9]{24}$/i.test(interviewId) ||
      answer.length > 32000
    ) {
      return res.status(400).json({
        success: false,
        message: "Interview Id and Answer are required",
      });
    }

    const interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    if (interview.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Interview already completed",
      });
    }

    const index = interview.currentQuestion;
    if (index !== req.body.questionIndex)
      return res
        .status(409)
        .json({ message: "Question changed. Reload interview." });
    const currentQuestion = interview.questions[index];

    if (!currentQuestion) {
      return res.status(400).json({
        success: false,
        message: "Invalid question index",
      });
    }

    currentQuestion.userAnswer = answer;

    const completed =
      interview.currentQuestion + 1 >= interview.questions.length;

    const result = await graph.invoke({
      action: "feedback",

      question: currentQuestion.question,

      answer,

      difficulty: currentQuestion.difficulty,

      completed,

      role: interview.role,

      type: interview.type,

      questions: interview.questions,
    });

    if (!result.feedback?.feedback || (completed && !result.report?.summary))
      throw new Error("Incomplete interview feedback");
    currentQuestion.feedback = result.feedback;

    interview.currentQuestion++;

    if (completed) {
      interview.status = "completed";

      interview.overallScore = result.report.overallScore;

      interview.summary = result.report.summary;

      interview.strengths = result.report.strengths;

      interview.weaknesses = result.report.weaknesses;

      interview.recommendations = result.report.recommendations;

      await interview.save();

      await cacheStore.del(`overview:v2:${userId}`).catch(() => {});

      return res.status(200).json({
        success: true,

        completed: true,

        interview,

        feedback: result.feedback,
      });
    }

    await interview.save();

    await cacheStore.del(`overview:v2:${userId}`).catch(() => {});

    return res.status(200).json({
      success: true,

      completed: false,

      currentQuestion: interview.currentQuestion,

      question: interview.questions[interview.currentQuestion],

      feedback: result.feedback,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

export const getInterview = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { id } = req.params;

    const interview = await Interview.findOne({
      _id: id,
      userId,
    });
    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    return res.status(200).json({
      success: true,
      interview,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};

export const getAllInterviews = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];

    const cache = await cacheStore.get(`overview:v2:${userId}`);

    if (cache) {
      return res.status(200).json(JSON.parse(cache));
    }

    const interviews = await Interview.find({ userId })
      .select("role type status createdAt overallScore questions.feedback")
      .sort({ createdAt: -1 })
      .lean();

    const completed = interviews.filter((item) => item.status === "completed");

    const totalQuestions = interviews.reduce(
      (sum, item) => sum + item.questions.length,
      0,
    );

    const averageScore =
      completed.length > 0
        ? Number(
            completed.reduce((sum, item) => sum + item.overallScore, 0) /
              completed.length,
          ).toFixed(1)
        : 0;

    const stats = {
      totalInterviews: interviews.length,
      totalQuestions,
      completed: completed.length,
      averageScore,
    };

    const getAverageData = (list) => {
      if (!list.length) {
        return [
          { skill: "Correctness", score: 0 },
          { skill: "Clarity", score: 0 },
          { skill: "Relevance", score: 0 },
          { skill: "Detail", score: 0 },
          { skill: "Efficiency", score: 0 },
          { skill: "Communication", score: 0 },
          { skill: "Problem solving", score: 0 },
          { skill: "Creativity", score: 0 },
        ];
      }

      const total = {
        correctness: 0,
        clarity: 0,
        relevance: 0,
        detail: 0,
        efficiency: 0,
        communication: 0,
        problemSolving: 0,
        creativity: 0,
      };

      list.forEach((interview) => {
        interview.questions.forEach((q) => {
          total.correctness += q.feedback.correctness || 0;
          total.clarity += q.feedback.clarity || 0;
          total.relevance += q.feedback.relevance || 0;
          total.detail += q.feedback.detail || 0;
          total.efficiency += q.feedback.efficiency || 0;
          total.communication += q.feedback.communication || 0;
          total.problemSolving += q.feedback.problemSolving || 0;
          total.creativity += q.feedback.creativity || 0;
        });
      });

      const count = list.reduce((sum, item) => sum + item.questions.length, 0);

      if (count === 0) {
        return [
          { skill: "Correctness", score: 0 },
          { skill: "Clarity", score: 0 },
          { skill: "Relevance", score: 0 },
          { skill: "Detail", score: 0 },
          { skill: "Efficiency", score: 0 },
          { skill: "Communication", score: 0 },
          { skill: "Problem solving", score: 0 },
          { skill: "Creativity", score: 0 },
        ];
      }

      return [
        {
          skill: "Correctness",
          score: Math.round(total.correctness / count),
        },
        {
          skill: "Clarity",
          score: Math.round(total.clarity / count),
        },

        {
          skill: "Relevance",
          score: Math.round(total.relevance / count),
        },

        {
          skill: "Detail",
          score: Math.round(total.detail / count),
        },

        {
          skill: "Efficiency",
          score: Math.round(total.efficiency / count),
        },

        {
          skill: "Communication",
          score: Math.round(total.communication / count),
        },

        {
          skill: "Problem solving",
          score: Math.round(total.problemSolving / count),
        },

        {
          skill: "Creativity",
          score: Math.round(total.creativity / count),
        },
      ];
    };

    const technicalInterviews = completed.filter(
      (item) => item.type === "technical",
    );

    const HrInterviews = completed.filter((item) => item.type === "hr");

    const technicalData = getAverageData(technicalInterviews);

    const hrData = getAverageData(HrInterviews);

    const technicalCount = technicalInterviews.length;

    const hrCount = HrInterviews.length;

    const payload = {
      success: true,
      interviews: interviews.map(({ questions, ...item }) => item),
      stats,
      technicalData,
      hrData,
      technicalCount,
      hrCount,
    };

    await cacheStore.set(
      `overview:v2:${userId}`,
      JSON.stringify(payload),
      "EX",
      600,
    );

    return res.status(200).json(payload);
  } catch (error) {
    return res.status(500).json({
      success: false,

      message: error.message,
    });
  }
};
