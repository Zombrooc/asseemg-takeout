import type { Request, RequestHandler, Response } from "express";
import type { SqliteDatabase } from "./db";

export const roles = ["ADMIN_DESKTOP", "STAFF"] as const;
export type Role = (typeof roles)[number];

export type AuthIdentity = {
	deviceId: string;
	operatorAlias: string | null;
	role: Role;
};

type DeviceRow = {
	device_id: string;
	operator_alias: string | null;
	role: string | null;
	revoked_at: string | null;
};

declare global {
	namespace Express {
		interface Locals {
			identity?: AuthIdentity;
		}
	}
}

function bearerToken(request: Request): string | null {
	const header = request.header("authorization");
	return header?.startsWith("Bearer ") ? header.slice(7).trim() || null : null;
}

/** Resolves identities only from a server-issued credential. Client body IDs are never authority. */
export function resolveIdentity(
	db: SqliteDatabase,
	request: Request,
	adminAccessToken: string,
): AuthIdentity | null {
	const token = bearerToken(request);
	if (!token) return null;
	if (token === adminAccessToken)
		return { deviceId: "desktop", operatorAlias: "Desktop", role: "ADMIN_DESKTOP" };
	const row = db
		.prepare("SELECT device_id, operator_alias, role, revoked_at FROM paired_devices WHERE access_token = ?")
		.get(token) as DeviceRow | undefined;
	if (!row || row.revoked_at || row.role !== "STAFF") return null;
	return { deviceId: row.device_id, operatorAlias: row.operator_alias, role: "STAFF" };
}

export function authenticate(db: SqliteDatabase, adminAccessToken: string): RequestHandler {
	return (request, response, next) => {
		const identity = resolveIdentity(db, request, adminAccessToken);
		if (!identity) {
			response.status(401).json({ error: "authentication required", code: "UNAUTHENTICATED" });
			return;
		}
		response.locals.identity = identity;
		next();
	};
}

export function authorize(...allowed: Role[]): RequestHandler {
	return (_request, response: Response, next) => {
		const identity = response.locals.identity;
		if (!identity) {
			response.status(401).json({ error: "authentication required", code: "UNAUTHENTICATED" });
			return;
		}
		if (!allowed.includes(identity.role)) {
			response.status(403).json({ error: "permission denied", code: "FORBIDDEN" });
			return;
		}
		next();
	};
}
