import { APPLICATION_ROLES } from "../../../shared/constants/roles.js";
import config from "../../../shared/config/index.js";
import ResponseFormatter from "../../../shared/utils/responseFormatter.js";

export class AuthController {
  constructor(authService) {
    if (!authService) {
      throw new Error("authService is required.");
    }

    this.authService = authService;
  }

  setAuthCookie(res, token) {
    res.cookie("authToken", token, {
      httpOnly: config.cookie.httpOnly,
      secure: config.cookie.secure,
      sameSite: config.cookie.sameSite,
      path: config.cookie.path,
      maxAge: config.cookie.expiresIn,
    });
  }

  clearAuthCookie(res) {
    res.clearCookie("authToken", {
      httpOnly: config.cookie.httpOnly,
      secure: config.cookie.secure,
      sameSite: config.cookie.sameSite,
      path: config.cookie.path,
    });
  }

  async onboardSuperAdmin(req, res, next) {
    try {
      const { username, email, password } = req.body;

      const superAdminData = {
        username,
        email,
        password,
        role: APPLICATION_ROLES.SUPER_ADMIN,
      };

      const { token, user } =
        await this.authService.onboardSuperAdmin(superAdminData);

      this.setAuthCookie(res, token);

      res
        .status(201)
        .json(
          ResponseFormatter.success(
            user,
            "Super admin created successfully",
            201,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  async register(req, res, next) {
    try {
      const { username, email, password, role } = req.body;

      const userData = {
        username,
        email,
        password,
        role: role || APPLICATION_ROLES.CLIENT_VIEWER,
      };

      const { token, user } = await this.authService.register(userData);

      this.setAuthCookie(res, token);

      res
        .status(201)
        .json(
          ResponseFormatter.success(user, "User created successfully", 201),
        );
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { username, password } = req.body;

      const { user, token } = await this.authService.login(username, password);

      this.setAuthCookie(res, token);

      res
        .status(200)
        .json(
          ResponseFormatter.success(user, "User logged in successfully", 200),
        );
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req, res, next) {
    try {
      const userId = req.user.userId;

      const result = await this.authService.getProfile(userId);

      res
        .status(200)
        .json(
          ResponseFormatter.success(
            result,
            "Profile fetched successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      this.clearAuthCookie(res);

      res
        .status(200)
        .json(ResponseFormatter.success({}, "Logout successful", 200));
    } catch (error) {
      next(error);
    }
  }
}
