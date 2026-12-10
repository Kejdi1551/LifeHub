import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessSharedEvent,
  cancelSharedEvent,
  createEventInvitation,
  createSharedEvent,
  transitionEventInvitation,
  transferEventOrganizer,
} from "./shared-event-utils.mjs";

const eventInput = {
  id: "event-1",
  organizerId: "alice",
  title: "  Concert  ",
  description: "  Live music  ",
  startsAt: 1796932800000,
  endsAt: 1796936400000,
  timeZone: "Europe/Warsaw",
  location: "  Warsaw  ",
  now: 1796800000000,
};

test("creates a normalized event with an explicit IANA timezone", () => {
  assert.deepEqual(createSharedEvent(eventInput), {
    id: "event-1",
    organizerId: "alice",
    title: "Concert",
    description: "Live music",
    startsAt: 1796932800000,
    endsAt: 1796936400000,
    timeZone: "Europe/Warsaw",
    location: "Warsaw",
    status: "scheduled",
    createdAt: 1796800000000,
    updatedAt: 1796800000000,
  });
});

test("rejects malformed event fields, invalid timezones, and reversed times", () => {
  assert.equal(createSharedEvent({ ...eventInput, title: " " }), null);
  assert.equal(createSharedEvent({ ...eventInput, endsAt: eventInput.startsAt }), null);
  assert.equal(createSharedEvent({ ...eventInput, startsAt: 1.5 }), null);
  assert.equal(createSharedEvent({ ...eventInput, timeZone: "Mars/Olympus" }), null);
  assert.equal(createSharedEvent({ ...eventInput, description: "x".repeat(1001) }), null);
  assert.equal(createSharedEvent({ ...eventInput, location: "x".repeat(201) }), null);
});

test("creates event invitations only when the organizer sends them to another user", () => {
  assert.deepEqual(createEventInvitation({
    eventId: "event-1",
    inviteeId: "bob",
    invitedBy: "alice",
    organizerId: "alice",
    now: 100,
  }), {
    eventId: "event-1",
    inviteeId: "bob",
    invitedBy: "alice",
    status: "pending",
    createdAt: 100,
    updatedAt: 100,
  });
  assert.equal(createEventInvitation({
    eventId: "event-1",
    inviteeId: "alice",
    invitedBy: "alice",
    organizerId: "alice",
    now: 100,
  }), null);
  assert.equal(createEventInvitation({
    eventId: "event-1",
    inviteeId: "bob",
    invitedBy: "mallory",
    organizerId: "alice",
    now: 100,
  }), null);
});

test("only invitees can accept or decline their pending event invitation", () => {
  const invite = createEventInvitation({
    eventId: "event-1", inviteeId: "bob", invitedBy: "alice", organizerId: "alice", now: 100,
  });
  assert.equal(transitionEventInvitation(invite, "accept", "alice", "alice", 110), null);
  assert.equal(transitionEventInvitation(invite, "accept", "mallory", "alice", 110), null);
  assert.equal(transitionEventInvitation(invite, "accept", "bob", "alice", 110).status, "accepted");
  assert.equal(transitionEventInvitation(invite, "decline", "bob", "alice", 110).status, "declined");
});

test("organizer can cancel pending invitations and remove accepted participants", () => {
  const invite = createEventInvitation({
    eventId: "event-1", inviteeId: "bob", invitedBy: "alice", organizerId: "alice", now: 100,
  });
  const accepted = transitionEventInvitation(invite, "accept", "bob", "alice", 110);
  assert.equal(transitionEventInvitation(invite, "cancel", "alice", "alice", 120).status, "cancelled");
  assert.equal(transitionEventInvitation(accepted, "remove", "alice", "alice", 120).status, "removed");
  assert.equal(transitionEventInvitation(accepted, "remove", "bob", "alice", 120), null);
});

test("participants can leave accepted events but cannot leave pending invitations", () => {
  const invite = createEventInvitation({
    eventId: "event-1", inviteeId: "bob", invitedBy: "alice", organizerId: "alice", now: 100,
  });
  assert.equal(transitionEventInvitation(invite, "leave", "bob", "alice", 110), null);
  const accepted = transitionEventInvitation(invite, "accept", "bob", "alice", 110);
  assert.equal(transitionEventInvitation(accepted, "leave", "bob", "alice", 120).status, "left");
});

test("only the organizer can cancel a scheduled event", () => {
  const event = createSharedEvent(eventInput);
  const nextTimestamp = eventInput.now + 10;
  assert.equal(cancelSharedEvent(event, "bob", nextTimestamp), null);
  assert.equal(cancelSharedEvent(event, "alice", nextTimestamp).status, "cancelled");
  assert.equal(cancelSharedEvent({ ...event, status: "cancelled" }, "alice", nextTimestamp + 10), null);
});


test("rejects out-of-order invitation and event cancellation timestamps", () => {
  const invite = createEventInvitation({
    eventId: "event-1", inviteeId: "bob", invitedBy: "alice", organizerId: "alice", now: 100,
  });
  assert.equal(transitionEventInvitation(invite, "accept", "bob", "alice", 99), null);
  const event = createSharedEvent({ ...eventInput, now: 100 });
  assert.equal(cancelSharedEvent(event, "alice", 99), null);
});


test("shared event visibility is limited to the organizer and accepted participants", () => {
  const event = createSharedEvent(eventInput);
  assert.equal(canAccessSharedEvent(event, "alice", []), true);
  assert.equal(canAccessSharedEvent(event, "bob", ["bob"]), true);
  assert.equal(canAccessSharedEvent(event, "bob", []), false);
  assert.equal(canAccessSharedEvent(event, "mallory", ["bob"]), false);
  assert.equal(canAccessSharedEvent(event, "bob", ["bob", ""]), false);
  assert.equal(canAccessSharedEvent(null, "alice", []), false);
});


test("organizer transfer is restricted to the current organizer and accepted participants", () => {
  const event = createSharedEvent(eventInput);
  assert.equal(transferEventOrganizer(event, "mallory", "bob", ["bob"], event.updatedAt + 1), null);
  assert.equal(transferEventOrganizer(event, "alice", "mallory", ["bob"], event.updatedAt + 1), null);
  assert.equal(transferEventOrganizer(event, "alice", "bob", [], event.updatedAt + 1), null);
  assert.equal(transferEventOrganizer(event, "alice", "alice", ["alice"], event.updatedAt + 1), null);
  assert.equal(transferEventOrganizer(event, "alice", "bob", ["bob"], event.updatedAt - 1), null);
  const transferred = transferEventOrganizer(event, "alice", "bob", ["bob"], event.updatedAt + 1);
  assert.equal(transferred.organizerId, "bob");
  assert.equal(transferred.updatedAt, event.updatedAt + 1);
  assert.equal(transferEventOrganizer({ ...event, status: "cancelled" }, "alice", "bob", ["bob"], event.updatedAt + 1), null);
});
test("only currently accepted invitations produce event membership access", async () => {
  const { getAcceptedEventParticipantIds } = await import("./shared-event-utils.mjs");
  const invitations = [
    { eventId: "event-1", inviteeId: "bob", status: "accepted" },
    { eventId: "event-1", inviteeId: "carol", status: "removed" },
    { eventId: "event-1", inviteeId: "dave", status: "left" },
    { eventId: "event-1", inviteeId: "erin", status: "pending" },
    { eventId: "event-2", inviteeId: "frank", status: "accepted" },
  ];
  const accepted = getAcceptedEventParticipantIds(invitations, "event-1");
  assert.deepEqual(accepted, ["bob"]);
  const event = createSharedEvent(eventInput);
  assert.equal(canAccessSharedEvent(event, "bob", accepted), true);
  assert.equal(canAccessSharedEvent(event, "carol", accepted), false);
  assert.equal(canAccessSharedEvent(event, "dave", accepted), false);
  assert.equal(canAccessSharedEvent(event, "erin", accepted), false);
  assert.equal(getAcceptedEventParticipantIds([...invitations, { eventId: "event-1", inviteeId: "", status: "accepted" }], "event-1").length, 0);
});
