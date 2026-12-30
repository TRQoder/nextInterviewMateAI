import crypto from "crypto";

import { getAuth } from "firebase-admin/auth";

import { app } from "../configs/firebase.js";
import User from "../model/user.model.js";
import cacheStore from "../../cache.js";

export const login = async (req, res) => {
  try {
    const { token } = req.body;

    const decoded = await getAuth(app).verifyIdToken(token);

    if (!decoded.email)
      return res.status(401).json({ message: "Email required" });
    const user = await User.findOneAndUpdate(
      { firebaseUid: decoded.uid },
      {
        $setOnInsert: {
          firebaseUid: decoded.uid,
          email: decoded.email,
          name: decoded.name || decoded.email.split("@")[0],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const sessionId = crypto.randomUUID();
    await cacheStore.set(
      "session:" + sessionId,
      JSON.stringify({ userId: user._id }),
      "EX",
      604800,
    );
    res.cookie("session", sessionId, {
      httpOnly: true,
      secure: req.secure,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });

    return res.json({
      success: true,
      user: {
        userId: user._id,
        name: user.name,
        email: user.email,
        interviewCoin: user.interviewCoin,
      },
    });
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Sign-in failed. Check your account and try again." });
  }
};

export const logout = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    if (sessionId) {
      await cacheStore.del(`session:${sessionId}`);
    }

    res.clearCookie("session", {
      httpOnly: true,
      secure: req.secure,
      sameSite: "lax",
    });

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Sign-in failed. Check your account and try again.",
    });
  }
};
