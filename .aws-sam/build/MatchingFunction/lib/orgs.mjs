// Profiles, shelter requirements, campaigns, issues and admin actions.
import { HttpError } from "./rules.mjs";
import { CATEGORIES } from "./rules.mjs";
import { json, getUser, needRole, text } from "./http.mjs";

const URGENCY = ["CRITICAL", "HIGH", "MEDIUM"];
const ORG_ROLES = ["NGO", "SHELTER"];
const strip = ({ PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, ...rest }) => rest;
const num = (v, lo, hi) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < lo || n > hi)
    throw new HttpError(400, "Invalid number.");
  return n;
};
const newId = (p) =>
  `${p}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

export function createOrgRouter({ db, notify = async () => {} }) {
  return async (event) => {
    try {
      const user = getUser(event);
      const method = event.requestContext.http.method;
      const path = event.requestContext.http.path.replace(/\/+$/, "");
      const body = event.body ? JSON.parse(event.body) : {};
      const now = new Date().toISOString();

      // ---- who am I? Creates my profile the first time (and an NGO/shelter record, unverified) ----
      if (method === "POST" && path.endsWith("/me")) {
        if (!user.role)
          throw new HttpError(
            403,
            "Your account has no role yet. Log out and log in again.",
          );
        const isOrg = ORG_ROLES.includes(user.role);
        const profile = {
          PK: `USER#${user.id}`,
          SK: "PROFILE",
          GSI1PK: "TYPE#USER",
          GSI1SK: now,
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          active: true,
          verified: !isOrg,
          createdAt: now,
        };
        if ((await db.putNew(profile)) && isOrg) {
          await db.putNew({
            PK: `${user.role}#${user.id}`,
            SK: "PROFILE",
            GSI1PK: `TYPE#${user.role}`,
            GSI1SK: now,
            id: user.id,
            name: user.name,
            area: "",
            address: "",
            lat: null,
            lng: null,
            phone: "",
            verified: false,
            createdAt: now,
          });
        }
        return json(200, {
          profile: strip(await db.getItem(`USER#${user.id}`, "PROFILE")),
        });
      }
      const me = await db.getItem(`USER#${user.id}`, "PROFILE");
      if (!me)
        throw new HttpError(
          403,
          "Open the dashboard once to finish setting up your account.",
        );
      if (me.active === false)
        throw new HttpError(403, "This account is suspended.");

      // ---- NGO/shelter edits its own details (name, place, map position) ----
      if (method === "PATCH" && path.endsWith("/me/org")) {
        needRole(user, ...ORG_ROLES);
        const set = {
          name: text(body.name, 100) || user.name,
          area: text(body.area, 80),
          address: text(body.address, 200),
          phone: text(body.phone, 30),
        };
        if (body.lat != null) set.lat = num(body.lat, -90, 90);
        if (body.lng != null) set.lng = num(body.lng, -180, 180);
        const org = await db.updateItem(
          `${user.role}#${user.id}`,
          "PROFILE",
          set,
        );
        return json(200, { org: strip(org) });
      }

      // ---- public lists everyone logged in can read ----
      if (method === "GET" && path.endsWith("/needs")) {
        const isAdmin = user.groups.includes("ADMIN");
        const keep = (o) => isAdmin || o.verified === true || o.id === user.id;
        const [shelters, ngos, reqs, camps] = await Promise.all(
          ["SHELTER", "NGO", "REQ", "CAMPAIGN"].map((t) =>
            db.listGsi("GSI1", `TYPE#${t}`),
          ),
        );
        return json(200, {
          shelters: shelters.filter(keep).map(strip),
          ngos: ngos.filter(keep).map(strip),
          requirements: reqs.map(strip),
          campaigns: camps.map(strip),
        });
      }

      // ---- shelter requirements ----
      if (method === "POST" && path.endsWith("/requirements")) {
        needRole(user, "SHELTER");
        if (!me.verified)
          throw new HttpError(
            403,
            "Your shelter must be verified by an admin first.",
          );
        if (
          !CATEGORIES.includes(body.category) ||
          !URGENCY.includes(body.urgency)
        )
          throw new HttpError(400, "Invalid category or urgency.");
        const shelter = await db.getItem(`SHELTER#${user.id}`, "PROFILE");
        const id = newId("req");
        const req = {
          PK: `REQ#${id}`,
          SK: "META",
          GSI1PK: "TYPE#REQ",
          GSI1SK: now,
          GSI2PK: `SHELTER#${user.id}`,
          GSI2SK: now,
          id,
          shelterId: user.id,
          shelterName: shelter.name,
          area: shelter.area || "",
          category: body.category,
          qtyNeeded: num(body.qtyNeeded, 1, 100000),
          qtyFulfilled: 0,
          urgency: body.urgency,
          status: "OPEN",
          notes: text(body.notes, 300),
          createdAt: now,
        };
        await db.putNew(req);
        if (req.urgency === "CRITICAL")
          await notify(
            "WarmCare: urgent shortage",
            `${req.shelterName} urgently needs ${req.qtyNeeded} ${req.category}.`,
          );
        return json(201, { requirement: strip(req) });
      }
      let m = path.match(/\/requirements\/([^/]+)$/);
      if (method === "PATCH" && m) {
        needRole(user, "SHELTER");
        const r = await db.getItem(`REQ#${m[1]}`, "META");
        if (!r || r.shelterId !== user.id)
          throw new HttpError(404, "Requirement not found.");
        if (!["OPEN", "CLOSED"].includes(body.status))
          throw new HttpError(400, "Status must be OPEN or CLOSED.");
        return json(200, {
          requirement: strip(
            await db.updateItem(`REQ#${m[1]}`, "META", { status: body.status }),
          ),
        });
      }

      // ---- campaigns ----
      if (method === "POST" && path.endsWith("/campaigns")) {
        needRole(user, "NGO");
        if (!me.verified)
          throw new HttpError(
            403,
            "Your NGO must be verified by an admin first.",
          );
        const deadline = new Date(body.deadline);
        if (
          Number.isNaN(deadline.getTime()) ||
          text(body.title, 100).length < 3
        )
          throw new HttpError(400, "Enter a title and a valid deadline.");
        const id = newId("camp");
        const c = {
          PK: `CAMPAIGN#${id}`,
          SK: "META",
          GSI1PK: "TYPE#CAMPAIGN",
          GSI1SK: now,
          id,
          ngoId: user.id,
          ngoName: user.name,
          title: text(body.title, 100),
          description: text(body.description, 500),
          targetItems: num(body.targetItems, 1, 1000000),
          collectedItems: 0,
          deadline: deadline.toISOString(),
          active: true,
        };
        await db.putNew(c);
        return json(201, { campaign: strip(c) });
      }
      m = path.match(/\/campaigns\/([^/]+)$/);
      if (method === "PATCH" && m) {
        needRole(user, "NGO");
        const c = await db.getItem(`CAMPAIGN#${m[1]}`, "META");
        if (!c || c.ngoId !== user.id)
          throw new HttpError(404, "Campaign not found.");
        return json(200, {
          campaign: strip(
            await db.updateItem(`CAMPAIGN#${m[1]}`, "META", {
              active: Boolean(body.active),
            }),
          ),
        });
      }

      // ---- issues ----
      if (method === "POST" && path.endsWith("/issues")) {
        const id = newId("iss");
        const title = text(body.title, 120);
        if (title.length < 3) throw new HttpError(400, "Enter a short title.");
        const issue = {
          PK: `ISSUE#${id}`,
          SK: "META",
          GSI1PK: "TYPE#ISSUE",
          GSI1SK: now,
          id,
          donationId: text(body.donationId, 40) || "General",
          reportedBy: user.name,
          reporterId: user.id,
          role: user.role,
          title,
          description: text(body.description, 1000),
          status: "OPEN",
          resolution: "",
          createdAt: now,
        };
        await db.putNew(issue);
        await notify(
          "WarmCare: issue reported",
          `${user.name} reported: ${title}`,
        );
        return json(201, { issue: strip(issue) });
      }
      if (method === "GET" && path.endsWith("/issues")) {
        needRole(user, "ADMIN");
        return json(200, {
          issues: (await db.listGsi("GSI1", "TYPE#ISSUE"))
            .map(strip)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        });
      }
      m = path.match(/\/issues\/([^/]+)$/);
      if (method === "PATCH" && m) {
        needRole(user, "ADMIN");
        return json(200, {
          issue: strip(
            await db.updateItem(`ISSUE#${m[1]}`, "META", {
              status: "RESOLVED",
              resolution: text(body.resolution, 500) || "Resolved by admin",
            }),
          ),
        });
      }

      // ---- admin: users, verification, suspension ----
      if (method === "GET" && path.endsWith("/admin/users")) {
        needRole(user, "ADMIN");
        return json(200, {
          users: (await db.listGsi("GSI1", "TYPE#USER")).map(strip),
        });
      }
      m = path.match(/\/admin\/users\/([^/]+)$/);
      if (method === "PATCH" && m) {
        needRole(user, "ADMIN");
        const target = await db.getItem(`USER#${m[1]}`, "PROFILE");
        if (!target) throw new HttpError(404, "User not found.");
        if (target.role === "ADMIN")
          throw new HttpError(400, "Admins cannot be changed here.");
        const set = {};
        if (typeof body.verified === "boolean") set.verified = body.verified;
        if (typeof body.active === "boolean") set.active = body.active;
        if (body.verified === false) set.active = false;
        if (body.verified === true) set.active = true;
        const updated = await db.updateItem(`USER#${m[1]}`, "PROFILE", set);
        if (ORG_ROLES.includes(target.role) && "verified" in set)
          await db
            .updateItem(`${target.role}#${target.id}`, "PROFILE", {
              verified: set.verified,
            })
            .catch(() => {});
        return json(200, { user: strip(updated) });
      }
      throw new HttpError(404, "Route not found.");
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message });
      console.error("Unhandled error", e);
      return json(500, { error: "Something went wrong. Please try again." });
    }
  };
}
