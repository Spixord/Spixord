class AppError(Exception):
    code = "BAD_REQUEST"

    def __init__(self, message: str, code: str | None = None):
        super().__init__(message)
        self.extensions = {"code": code or self.code}  # GraphQL picks this up
