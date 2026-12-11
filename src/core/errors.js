class TokLeysError extends Error {
  constructor(message, code = "TOKLEYS_ERROR", details = null) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class AuthError extends TokLeysError {
  constructor(message, code = "AUTH_ERROR", details = null) {
    super(message, code, details);
  }
}

class SessionError extends TokLeysError {
  constructor(message, code = "SESSION_ERROR", details = null) {
    super(message, code, details);
  }
}

class ConnectionError extends TokLeysError {
  constructor(message, code = "CONNECTION_ERROR", details = null) {
    super(message, code, details);
  }
}

class PermissionError extends TokLeysError {
  constructor(message, code = "PERMISSION_ERROR", details = null) {
    super(message, code, details);
  }
}

class ValidationError extends TokLeysError {
  constructor(message, code = "VALIDATION_ERROR", details = null) {
    super(message, code, details);
  }
}

export {
  TokLeysError,
  AuthError,
  SessionError,
  ConnectionError,
  PermissionError,
  ValidationError
};
