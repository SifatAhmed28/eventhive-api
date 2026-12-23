export type ErrorDetail = {
    field?: string;
    message: string;
};

export class AppError extends Error {
    statusCode: number;
    errors?: ErrorDetail[];

    constructor(statusCode: number, message: string, errors?: ErrorDetail[]) {
        super(message);
        this.statusCode = statusCode;
        if (errors !== undefined) {
            this.errors = errors;
        }
    }
}
