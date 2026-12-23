// Small validation helpers used by the services.
export const isNonEmptyString = (value: unknown) => {
    return typeof value === "string" && value.trim().length > 0;
};

export const isValidEmail = (value: unknown) => {
    if (typeof value !== "string") {
        return false;
    }
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

export const parseId = (value: string) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return null;
    }
    return id;
};


export const parsePositiveInt = (value: unknown) => {
    if (typeof value !== "number" && typeof value !== "string") {
        return null;
    }

    const number = Number(value);
    if (
        !Number.isInteger(number) ||
        number <= 0 ||
        number > 2147483647
    ) {
        return null;
    }

    return number;
};


export const parseNumber = (value: unknown) => {
    if (typeof value !== "number" && typeof value !== "string") {
        return null;
    }

    if (typeof value === "string" && value.trim() === "") {
        return null;
    }

    const number = Number(value);
    if (!Number.isFinite(number)) {
        return null;
    }

    return number;
};


export const parseDate = (value: unknown) => {
    if (typeof value !== "string" || value.trim() === "") {
        return null;
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
        return null;
    }

    return date;
};
