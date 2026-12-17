export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Pakistani mobile numbers like 03001234567 (spaces and dashes are allowed). */
export const PK_PHONE_RE = /^03\d{9}$/;

export const cleanPhone = (value) => value.replace(/[\s-]/g, "");
