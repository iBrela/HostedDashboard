const { after, before, beforeEach, describe, it } = require("node:test");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} = require("@firebase/rules-unit-testing");
const {
  equalTo, get, orderByChild, orderByValue, query, ref, remove, set, update,
} = require("firebase/database");
const { addDoc, collection, doc, getDoc, getDocs, setDoc, updateDoc } = require("firebase/firestore");
const { deleteObject, getBytes, ref: fileRef, uploadBytes } = require("firebase/storage");

const rules = (name) => readFileSync(path.join(__dirname, "..", name), "utf8");
const job = (extra) => ({
  customerId: "cust", assignedTo: "", jobStatus: "Open", jobDesc: "Leak",
  paymentStatus: "", custpay: "", handypay: "", ...extra,
});

let env;
const dbAs = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).database();
const storeAs = (uid) => env.authenticatedContext(uid).firestore();
const filesAs = (uid) => env.authenticatedContext(uid).storage();
const seed = (data) => env.withSecurityRulesDisabled((c) => set(ref(c.database()), data));

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-handyman-rules",
    database: { host: "127.0.0.1", port: 9405, rules: rules("database.rules.json") },
    firestore: { host: "127.0.0.1", port: 9480, rules: rules("firestore.rules") },
    storage: { host: "127.0.0.1", port: 9499, rules: rules("storage.rules") },
  });
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  // "cust" and "handy" are older profiles whose ids differ from their login uid.
  await seed({
    accounts: {
      custUid: { customerId: "cust" },
      cust2Uid: { customerId: "cust2" },
      handyUid: { handymanId: "handy" },
      handy2Uid: { handymanId: "handy2" },
    },
    admin: {
      bossUid: { email: "boss@x.test", role: "Admin", status: "active" },
      staffUid: { email: "staff@x.test", role: "Staff", status: "active" },
      goneUid: { email: "gone@x.test", role: "Admin", status: "inactive" },
    },
    User: {
      cust: {
        firstName: "Asha", phoneNumber: "+8801700000001", authUid: "custUid", status: "Verified",
        averageRating: 0, allJobs: { a: "open", b: "offered", c: "done" },
        notAssignedJobs: { a: "open" }, assignedJobs: { b: "offered" },
      },
      cust2: { firstName: "Babu", authUid: "cust2Uid" },
    },
    Handyman: {
      handy: {
        firstName: "Hasan", nid: "123", authUid: "handyUid", verificationStatus: "pending",
        inProgressJobs: { x: "done" },
      },
      handy2: { firstName: "Hana", authUid: "handy2Uid", verificationStatus: "approved" },
    },
    Job: {
      open: job(),
      offered: job({ assignedTo: "handy", jobStatus: "Offered", assignment: { by: "admin" } }),
      done: job({ assignedTo: "handy", jobStatus: "Done" }),
    },
    serviceAnalytics: { 2025: { 2026: { May: { newUsers: 4 } } } },
  });
});

describe("signed out", () => {
  for (const node of ["/", "User", "Handyman", "Job", "admin", "accounts", "Reviews", "Payments"]) {
    it(`cannot read ${node}`, () => assertFails(get(ref(dbAs(null), node))));
  }
});

describe("sign-up", () => {
  const signUp = (uid, over = {}, link = uid) => update(ref(dbAs(uid)), {
    [`accounts/${uid}/customerId`]: link,
    [`User/${link}`]: {
      userId: link, firstName: "New", authUid: uid, isPhoneVerified: true, status: "Verified",
      approvedBy: "", averageRating: 0, reviewCount: 0, ...over,
    },
  });
  const signUpHandyman = (over = {}) => update(ref(dbAs("newUid")), {
    "accounts/newUid/handymanId": "newUid",
    "Handyman/newUid": {
      handymanId: "newUid", firstName: "New", authUid: "newUid", isPhoneVerified: true,
      verificationStatus: "pending", certificateApprovedStatus: "pending", approvedBy: "",
      averageRating: 0, reviewCount: 0, ...over,
    },
  });

  it("creates a customer", () => assertSucceeds(signUp("newUid")));
  it("creates a handyman", () => assertSucceeds(signUpHandyman()));
  it("lets a customer add a handyman profile", () => assertSucceeds(update(ref(dbAs("custUid")), {
    "accounts/custUid/handymanId": "custUid",
    "Handyman/custUid": { firstName: "Asha", authUid: "custUid", verificationStatus: "pending" },
  })));
  it("refuses a stored password", () => assertFails(signUp("newUid", { password: "secret123" })));
  it("refuses a made-up rating", () => assertFails(signUp("newUid", { averageRating: 5 })));
  it("refuses claiming someone's profile", () => assertFails(signUp("newUid", {}, "cust")));
  it("refuses claiming a deleted profile's id", () => assertFails(signUp("newUid", {}, "deleted")));
  it("refuses a second customer profile", () => assertFails(signUp("custUid")));
  for (const status of ["approved", "Verified", "active"]) {
    it(`refuses self-verifying as ${status}`, () =>
      assertFails(signUpHandyman({ verificationStatus: status })));
  }
  it("refuses a profile without its link", () =>
    assertFails(set(ref(dbAs("newUid"), "User/newUid"), { firstName: "New", authUid: "newUid" })));
});

describe("profiles", () => {
  it("owner reads and edits their own", async () => {
    await assertSucceeds(get(ref(dbAs("custUid"), "accounts/custUid/customerId")));
    await assertSucceeds(get(ref(dbAs("custUid"), "User/cust")));
    await assertSucceeds(update(ref(dbAs("custUid"), "User/cust"), { city: "Dhaka", bio: "Hi" }));
  });
  it("others see the public fields only", async () => {
    await assertSucceeds(get(ref(dbAs("handyUid"), "User/cust/firstName")));
    await assertSucceeds(get(ref(dbAs("custUid"), "Handyman/handy/verificationStatus")));
    await assertFails(get(ref(dbAs("handyUid"), "User/cust")));
    await assertFails(get(ref(dbAs("handyUid"), "User/cust/phoneNumber")));
    await assertFails(get(ref(dbAs("custUid"), "Handyman/handy/nid")));
  });
  it("nobody can list or search profiles", async () => {
    await assertFails(get(ref(dbAs("custUid"), "User")));
    await assertFails(get(query(ref(dbAs("custUid"), "User"), orderByChild("email"), equalTo("a@b.c"))));
  });
  it("others cannot edit", () =>
    assertFails(set(ref(dbAs("cust2Uid"), "User/cust/firstName"), "Hacked")));
  it("owner cannot verify or rate themselves, or store a password", async () => {
    const db = dbAs("handyUid");
    await assertFails(set(ref(db, "Handyman/handy/verificationStatus"), "approved"));
    await assertFails(set(ref(db, "Handyman/handy/verified"), true));
    await assertFails(set(ref(db, "Handyman/handy/averageRating"), 5));
    await assertFails(set(ref(db, "Handyman/handy/password"), "secret123"));
    await assertFails(set(ref(db, "Handyman/handy/authUid"), "otherUid"));
  });
  it("a removed status cannot be set to something better", async () => {
    const db = dbAs("handyUid");
    await remove(ref(db, "Handyman/handy/verificationStatus")).catch(() => {});
    await assertFails(set(ref(db, "Handyman/handy/verificationStatus"), "approved"));
  });
});

describe("jobs", () => {
  it("customer posts a job with its index entries", () => assertSucceeds(update(ref(dbAs("custUid")), {
    "Job/new": job(), "User/cust/allJobs/n": "new", "User/cust/notAssignedJobs/n": "new",
  })));
  it("nobody posts as someone else, or pre-assigned", async () => {
    await assertFails(set(ref(dbAs("cust2Uid"), "Job/new"), job()));
    await assertFails(set(ref(dbAs("custUid"), "Job/new"), job({ assignedTo: "handy" })));
  });
  it("signed-in users browse jobs, owners edit them", async () => {
    await assertSucceeds(get(ref(dbAs("handy2Uid"), "Job")));
    await assertSucceeds(set(ref(dbAs("custUid"), "Job/open"), job({ jobDesc: "Bigger leak" })));
    await assertFails(set(ref(dbAs("cust2Uid"), "Job/open/jobDesc"), "x"));
    await assertFails(set(ref(dbAs("handy2Uid"), "Job/offered/jobStatus"), "Accepted"));
  });
  it("only an admin assigns", async () => {
    await assertFails(set(ref(dbAs("handyUid"), "Job/open/assignedTo"), "handy"));
    await assertFails(set(ref(dbAs("custUid"), "Job/open/assignedTo"), "handy"));
    await assertSucceeds(set(ref(dbAs("staffUid"), "Job/open/assignedTo"), "handy"));
  });
  it("handyman applies only as themselves", async () => {
    await assertSucceeds(set(ref(dbAs("handyUid"), "Job/open/quotedHandymen/handy"), true));
    await assertFails(set(ref(dbAs("handyUid"), "Job/open/quotedHandymen/handy2"), true));
    await assertFails(set(ref(dbAs("cust2Uid"), "Job/open/quotedHandymen/cust2"), true));
  });
  it("assigned handyman accepts and updates the lists", async () => {
    const db = dbAs("handyUid");
    await assertSucceeds(update(ref(db, "Job/offered"), { jobStatus: "Accepted", jobStatusHandyman: "Accepted" }));
    await assertSucceeds(get(query(ref(db, "User/cust/assignedJobs"), orderByValue(), equalTo("offered"))));
    await assertSucceeds(set(ref(db, "User/cust/inProgressJobs/z"), "offered"));
    await assertSucceeds(remove(ref(db, "User/cust/assignedJobs/b")));
  });
  it("assigned handyman declines in one write", () => assertSucceeds(update(ref(dbAs("handyUid")), {
    "Job/offered/assignedTo": "", "Job/offered/assignment": null, "Job/offered/jobStatus": "Open",
    "User/cust/assignedJobs/b": null, "User/cust/notAssignedJobs/offered": "offered",
    "Handyman/handy/cancelledJobs/offered": "offered",
  })));
  it("customer moves the handyman's list entry", async () => {
    const db = dbAs("custUid");
    await assertSucceeds(remove(ref(db, "Handyman/handy/inProgressJobs/x")));
    await assertSucceeds(set(ref(db, "Handyman/handy/completedJobs/x"), "done"));
  });
  it("others cannot touch the lists", async () => {
    await assertFails(remove(ref(dbAs("handy2Uid"), "User/cust/assignedJobs/b")));
    await assertFails(set(ref(dbAs("cust2Uid"), "Handyman/handy/completedJobs/x"), "done"));
    // Neither a handyman link nor an assignee: must not match as null === null.
    await assertFails(remove(ref(dbAs("cust2Uid"), "User/cust/notAssignedJobs/a")));
  });
  it("each side sets only its own payment fields", async () => {
    await assertSucceeds(set(ref(dbAs("handyUid"), "Job/done/handypay"), "500"));
    await assertFails(set(ref(dbAs("custUid"), "Job/done/handypay"), "1"));
    await assertFails(set(ref(dbAs("handyUid"), "Job/done/paymentStatus"), "done"));
    await assertSucceeds(update(ref(dbAs("custUid"), "Job/done"), { custpay: "500", paymentStatus: "done" }));
  });
});

describe("reviews", () => {
  const review = (over) => ({
    jobId: "done", customerId: "cust", handymanId: "handy", rating: 4.5, reviewerType: "customer", ...over,
  });
  it("each side reviews a finished job once", async () => {
    const id = "Reviews/done_customer";
    await assertSucceeds(set(ref(dbAs("custUid"), id), review()));
    await assertFails(set(ref(dbAs("custUid"), id), review({ rating: 1 })));
    await assertSucceeds(set(ref(dbAs("handyUid"), "Reviews/done_handyman"), review({ reviewerType: "handyman" })));
  });
  it("refuses fake reviews", async () => {
    await assertFails(set(ref(dbAs("cust2Uid"), "Reviews/done_customer"), review()));
    await assertFails(set(ref(dbAs("custUid"), "Reviews/other"), review()));
    await assertFails(set(ref(dbAs("custUid"), "Reviews/done_customer"), review({ rating: 50 })));
    await assertFails(set(ref(dbAs("custUid"), "Reviews/offered_customer"), review({ jobId: "offered" })));
  });
});

describe("admins", () => {
  it("staff manage app data but not admin accounts", async () => {
    const db = dbAs("staffUid");
    for (const node of ["User", "Handyman", "Job", "Reviews", "Payments", "Settings", "support_requests",
      "userEngagement/2025", "serviceAnalytics/2025", "dashboard_content"]) {
      await assertSucceeds(get(ref(db, node)));
    }
    await assertSucceeds(set(ref(db, "Handyman/handy/verificationStatus"), "approved"));
    await assertSucceeds(set(ref(db, "Settings/jobAssignment"), { mode: "MANUAL" }));
    await assertSucceeds(get(ref(db, "admin/staffUid")));
    await assertFails(get(ref(db, "admin")));
    await assertFails(set(ref(db, "admin/staffUid/role"), "Admin"));
  });
  it("full admins manage admin accounts, without passwords", async () => {
    const db = dbAs("bossUid");
    await assertSucceeds(get(ref(db, "admin")));
    await assertSucceeds(set(ref(db, "admin/n"), { email: "n@x.test", role: "Staff", status: "active" }));
    await assertFails(set(ref(db, "admin/n/password"), "secret123"));
  });
  it("inactive admins and app users get nothing", async () => {
    await assertFails(get(ref(dbAs("goneUid"), "User")));
    await assertFails(set(ref(dbAs("custUid"), "admin/custUid"), { role: "Admin", status: "active" }));
    await assertFails(get(ref(dbAs("custUid"), "support_requests")));
  });
});

describe("other nodes", () => {
  it("counters go up by one", async () => {
    const at = "serviceAnalytics/2025/2026/May/newUsers";
    await assertSucceeds(set(ref(dbAs("custUid"), at), 5));
    await assertFails(set(ref(dbAs("custUid"), at), 900));
  });
  it("support requests can be sent, not read or replaced", async () => {
    const at = ref(dbAs("custUid"), "support_requests/REQ-1");
    await assertSucceeds(set(at, { message: "Help" }));
    await assertFails(set(at, { message: "Changed" }));
    await assertFails(get(at));
  });
  it("payments are never client-writable", () =>
    assertFails(set(ref(dbAs("custUid"), "Payments/x"), { status: "success" })));
});

describe("chat", () => {
  const chat = { chatID: "c", memberAuthUids: ["custUid", "handyUid"] };
  it("works for its two members only", async () => {
    const mine = storeAs("handyUid");
    await assertSucceeds(getDoc(doc(mine, "chats/c")));
    await assertSucceeds(setDoc(doc(mine, "chats/c"), chat));
    const message = { content: "Hi", senderAuthUid: "handyUid" };
    await assertSucceeds(addDoc(collection(mine, "chats/c/messages"), message));
    await assertSucceeds(getDocs(collection(storeAs("custUid"), "chats/c/messages")));

    const outsider = storeAs("cust2Uid");
    await assertFails(getDoc(doc(outsider, "chats/c")));
    await assertFails(getDocs(collection(outsider, "chats/c/messages")));
    await assertFails(updateDoc(doc(outsider, "chats/c"), { memberAuthUids: ["cust2Uid", "handyUid"] }));
    await assertFails(addDoc(collection(storeAs("custUid"), "chats/c/messages"), message));
  });
  it("cannot be created for other people", () =>
    assertFails(setDoc(doc(storeAs("cust2Uid"), "chats/c"), chat)));
});

describe("files", () => {
  const photo = new Uint8Array([1, 2, 3]);
  const meta = (uid) => ({ contentType: "image/jpeg", customMetadata: { ownerUid: uid } });
  it("keeps ID photos to their owner", async () => {
    const at = "photo_id_cards/custUid/a.jpg";
    await assertSucceeds(uploadBytes(fileRef(filesAs("custUid"), at), photo, { contentType: "image/jpeg" }));
    await assertSucceeds(getBytes(fileRef(filesAs("custUid"), at)));
    await assertFails(getBytes(fileRef(filesAs("handyUid"), at)));
    await assertFails(uploadBytes(fileRef(filesAs("handyUid"), "photo_id_cards/custUid/b.jpg"), photo, { contentType: "image/jpeg" }));
  });
  it("lets only the uploader replace job photos", async () => {
    const at = "jobImages/open/image_0.jpg";
    await assertSucceeds(uploadBytes(fileRef(filesAs("custUid"), at), photo, meta("custUid")));
    await assertSucceeds(getBytes(fileRef(filesAs("handyUid"), at)));
    await assertFails(uploadBytes(fileRef(filesAs("handyUid"), at), photo, meta("handyUid")));
    await assertFails(deleteObject(fileRef(filesAs("handyUid"), at)));
    await assertSucceeds(uploadBytes(fileRef(filesAs("custUid"), at), photo, meta("custUid")));
  });
  it("accepts images only", () => assertFails(uploadBytes(
    fileRef(filesAs("custUid"), "profile_pictures/a.jpg"), photo,
    { contentType: "text/html", customMetadata: { ownerUid: "custUid" } })));
});
