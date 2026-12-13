# Friendships

| Field | Value |
| --- | --- |
| Primary actor | Signed-in player, via the game client |
| Goal | Invite other players as friends, accept or decline incoming invitations, list friends, and remove friendships. |
| Status | Draft |
| Linked requirements | FR-011, NFR-001, NFR-002, NFR-003 |
| Entities | User, Friendship, FriendshipId, FriendshipStatus |

## Preconditions

- The player has a valid JWT session.
- The target player exists when sending an invitation.

## Trigger

- The player opens the Friends view or submits a friend action (invite, accept, decline, remove).

The behavior below describes the current implementation. Updating this guide does not change production rules or grant formal approval.

## Main success scenario

1. **Send invitation:** The client sends `POST /api/v1/friends/invitations` with `{ username }`. The API resolves the target user by normalized username, validates no self-invite and no existing pending/accepted relationship, persists a `pending` friendship, and returns `201` with the invitation summary.
2. **List relationships:** The client sends `GET /api/v1/friends`. The API returns `200` with `{ friends, incomingRequests, outgoingRequests }`, each exposing only public user data (`friendshipId`, `username`, `status`, `createdAt`, `acceptedAt`).
3. **Accept invitation:** The addressee sends `POST /api/v1/friends/invitations/{friendshipId}/accept`. The API transitions status from `pending` to `accepted` with the current timestamp and returns `200`.
4. **Decline invitation:** The addressee sends `POST /api/v1/friends/invitations/{friendshipId}/decline`. The API checks that the caller is the addressee, deletes the relationship and returns `204`. The current action does not separately require `pending` status; it can also remove an accepted relationship.
5. **Remove a relationship:** Either participant sends `DELETE /api/v1/friends/{friendshipId}`. The API permits either participant to delete a pending or accepted relationship and returns `204`.

## Exception flows

- **E1 — Unauthenticated:** Missing, invalid or expired bearer token returns `401`.
- **E2 — Target user not found:** Sending an invitation to an unknown username returns `404`.
- **E3 — Self-invitation:** Inviting oneself returns `400`.
- **E4 — Duplicate relationship:** Inviting a user with an existing pending or accepted friendship returns `409`.
- **E5 — Unauthorized action on invitation:** Accepting or declining an invitation where the caller is not the addressee, or deleting a relationship where the caller is not a participant, returns `403`.
- **E6 — Invitation not found / already accepted:** Acting on an unknown `friendshipId` returns `404`; accepting an already accepted friendship returns `409`.

## Business rules

- A friendship is symmetric once `accepted` and unique per unordered pair of users.
- A player cannot invite themselves.
- Only the addressee can accept or decline. Accept requires `pending` status; decline checks the addressee but does not restrict status.
- Either participant can remove a `pending` or `accepted` relationship via `DELETE`.
- Responses never expose password hashes, roles or internal persistence fields.
