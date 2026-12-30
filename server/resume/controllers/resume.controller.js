import { resumeAgent } from "../agents/resume.agent.js";
import extractText from "../config/pdf.js";
import Resume from "../models/resume.model.js";

export const uploadResume = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Resume PDF is required",
      });
    }
    const userId = req.headers["x-user-id"];

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "UserId is required",
      });
    }

    let resumeText;
    try {
      resumeText = await extractText(file.buffer);
    } catch {
      return res
        .status(422)
        .json({ message: "Use an unlocked, readable PDF." });
    }
    if (resumeText.length < 35)
      return res
        .status(422)
        .json({
          message: "No readable resume text. Use a text PDF instead of a scan.",
        });
    const response = await resumeAgent(resumeText.slice(0, 30000));
    const parsed = JSON.parse(
      response
        .trim()
        .replace(/^```(?:json)?/i, "")
        .replace(/```$/, ""),
    );
    if (
      !Number.isFinite(Number(parsed?.score)) ||
      !Array.isArray(parsed.skills)
    )
      throw new Error("Invalid analysis");
    const fields = ["name", "email", "phone", "summary", "suggestedRole"];
    const data = { score: Math.min(100, Math.max(0, Number(parsed.score))) };
    for (const key of fields)
      data[key] = typeof parsed[key] === "string" ? parsed[key] : "";
    for (const key of [
      "skills",
      "strengths",
      "weaknesses",
      "missingSkills",
      "recommendations",
    ]) {
      data[key] = Array.isArray(parsed[key])
        ? parsed[key].filter((x) => typeof x === "string")
        : [];
    }
    for (const [key, label] of Object.entries({
      projects: "name",
      education: "degree",
      experience: "title",
    })) {
      data[key] = Array.isArray(parsed[key])
        ? parsed[key]
            .filter(Boolean)
            .map((x) => (typeof x === "string" ? { [label]: x } : x))
        : [];
    }
    const resume = await Resume.findOneAndUpdate(
      { userId },
      { $set: { ...data, extractedText: resumeText, userId } },
      { new: true, upsert: true, runValidators: true },
    ).select("-extractedText");
    return res.status(200).json({
      success: true,
      message: "Resume analyzed successfully",
      data: resume,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getResume = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];

    const resume = await Resume.findOne({ userId })
      .select("-extractedText")
      .lean();
    return res.json({ success: true, data: resume });
  } catch {
    return res.status(500).json({ message: "Resume lookup failed" });
  }
};
