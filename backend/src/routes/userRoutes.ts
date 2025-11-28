import { Router } from "express";
import { register, login, sendOtp, verifyOtp } from "../controllers/userController";
import { attachUser } from "../middlewares/auth";

const router = Router();

// Fail-fast assertion for controller exports
(() => {
  try {
    const _ctrl = require("../controllers/userController");
    const badCtrl: string[] = [];
    ["register", "login", "sendOtp", "verifyOtp"].forEach((k) => {
      if (typeof _ctrl[k] !== "function") badCtrl.push(`${k}:${typeof _ctrl[k]}`);
    });
    const _auth = require("../middlewares/auth");
    if (typeof _auth.attachUser !== "function") badCtrl.push("attachUser:missing");
    if (badCtrl.length) throw new Error(`userRoutes validation failed: ${badCtrl.join(", ")}`);
  } catch (err) {
    const msg = err && (err as any).message ? (err as any).message : String(err);
    throw new Error(`userRoutes startup validation error: ${msg}`);
  }
})();

router.post("/register", register);
router.post("/login", login);
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);

export default router;