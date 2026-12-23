# NexusBlog API Documentation

**Production Base URL:** `https://nexusblog-5irt.onrender.com`  
**Local Base URL:** `http://localhost:5000`  
**Interactive Swagger UI:** `https://nexusblog-5irt.onrender.com/api-docs`

---

## Tester Accounts (Seeded Dummy Users)

Run the seed script to create the default tester accounts (only created if no `ADMIN` / `USER` exists yet):
```bash
npm run seed
```

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@nexusblog.com` | `Admin@1234` | Full access (comment moderation, post stats, user deletion) |
| **USER** | `user@nexusblog.com` | `User@1234` | Standard user access (posts, comments, bookmarks, reactions, subscriptions) |

---

## Authentication & Response Format

* **Protected Routes:** Pass the JWT access token in the `Authorization` header:
  ```text
  Authorization: Bearer <accessToken>
  ```
* **Success Envelope:**
  ```json
  {
    "success": true,
    "message": "Operation message",
    "data": {}
  }
  ```
* **Error Envelope:**
  ```json
  {
    "success": false,
    "message": "Error description"
  }
  ```

---

## 1. Auth (`/api/auth`)

### `POST /api/auth/login`
**Auth:** Public  
**Input:**
```json
{
  "email": "user@nexusblog.com",
  "password": "User@1234"
}
```
*(Password rules: 8–64 chars, uppercase, lowercase, number, special character, no spaces.)*  
**Output (`200 OK`):** Sets `accessToken` and `refreshToken` HTTP-only cookies.
```json
{
  "success": true,
  "message": "User Login Successfully!",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### `POST /api/auth/refresh-token`
**Auth:** `refreshToken` HTTP-only cookie  
**Input:** None (reads `req.cookies.refreshToken`)  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

## 2. Users (`/api/users`)

### `POST /api/users/register`
**Auth:** Public  
**Input:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123!",
  "profilePhoto": "https://example.com/avatar.png",
  "role": "USER"
}
```
*(Optional: `profilePhoto`, `role` (`"USER" | "AUTHOR" | "ADMIN"`))*  
**Output (`201 Created`):**
```json
{
  "success": true,
  "message": "User registered successfully!",
  "data": {
    "id": "uuid",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "activeStatus": "ACTIVE",
    "role": "USER",
    "createdAt": "2026-12-23T00:00:00.000Z",
    "updatedAt": "2026-12-23T00:00:00.000Z",
    "profile": {
      "id": "uuid",
      "userId": "uuid",
      "profilePhoto": "https://example.com/avatar.png",
      "bio": null
    }
  }
}
```

### `GET /api/users/me`
**Auth:** `USER | AUTHOR | ADMIN`  
**Output (`200 OK`):** Returns the authenticated user's object (without `password`) and `profile`.

### `PUT /api/users/my-profile`
**Auth:** `USER | AUTHOR | ADMIN`  
**Input:**
```json
{
  "name": "Jane Updated",
  "profilePhoto": "https://example.com/new.png",
  "bio": "Backend Developer"
}
```
**Output (`200 OK`):** Returns the updated user and `profile` object.

### `DELETE /api/users/:id`
**Auth:** `ADMIN` only  
**Output (`200 OK`):** Returns the deleted user record.

---

## 3. Posts (`/api/posts`)

### `POST /api/posts`
**Auth:** `USER | AUTHOR | ADMIN` *(Requires active subscription if `isPremium: true`)*  
**Input:**
```json
{
  "title": "Getting Started with Redis",
  "content": "Detailed guide on Redis caching in Node.js...",
  "tags": ["redis", "nodejs"],
  "thumbnail": "https://example.com/thumb.png",
  "isPremium": false,
  "isFeatured": false,
  "status": "PUBLISHED"
}
```
**Output (`201 Created`):** Returns the created `Post` object.

### `GET /api/posts`
**Auth:** Public  
**Query Params:** `search`, `tag`, `sort` (`"popular" | "latest"`), `page`, `limit`  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Posts retrieved successfully!",
  "data": {
    "meta": { "total": 10, "page": 1, "limit": 10, "totalPages": 1 },
    "data": []
  }
}
```

### `GET /api/posts/popular`
**Auth:** Public *(Redis cached for 60s)*  
**Query Params:** `timeframe` (`"all" | "day" | "week" | "month"`), `limit` (max `20`)  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Popular posts retrieved successfully!",
  "data": {
    "timeframe": "all",
    "limit": 10,
    "data": [
      {
        "id": "uuid",
        "title": "Getting Started with Redis",
        "views": 120,
        "likes": 15,
        "popularityScore": 175
      }
    ]
  }
}
```

### `GET /api/posts/my-post`
**Auth:** `USER | AUTHOR | ADMIN`  
**Output (`200 OK`):** Returns paginated posts created by the authenticated user.

### `GET /api/posts/stats`
**Auth:** `ADMIN` only  
**Output (`200 OK`):** Returns platform post statistics.

### `GET /api/posts/:postId`
**Auth:** Optional (`optionalAuthMiddleware`; required with active subscription if post is premium)  
**Output (`200 OK`):** Returns the post details, author, approved comments, and reaction counts.

### `PATCH /api/posts/:postId`
**Auth:** `USER | AUTHOR | ADMIN` (owner or `ADMIN`)  
**Input:** Partial `Post` fields (`title`, `content`, `tags`, `thumbnail`, `isPremium`, `isFeatured`, `status`)  
**Output (`200 OK`):** Returns the updated `Post` object.

### `DELETE /api/posts/:postId`
**Auth:** `USER | AUTHOR | ADMIN` (owner or `ADMIN`)  
**Output (`200 OK`):** Returns the deleted `Post` object.

---

## 4. Comments (`/api/comments`)

### `POST /api/comments`
**Auth:** `USER | AUTHOR | ADMIN` *(Requires active subscription on premium posts)*  
**Input:**
```json
{
  "postId": "uuid",
  "content": "Great article!"
}
```
**Output (`201 Created`):** Returns the created `Comment` object.

### `GET /api/comments/author/:authorId` & `GET /api/comments/:commentId`
**Auth:** Public  
**Output (`200 OK`):** Returns comments by author or a single comment by ID.

### `PATCH /api/comments/:commentId`
**Auth:** `USER | AUTHOR | ADMIN` (owner or `ADMIN`)  
**Input:**
```json
{
  "content": "Updated comment text"
}
```
**Output (`200 OK`):** Returns the updated `Comment` object.

### `DELETE /api/comments/:commentId`
**Auth:** `USER | AUTHOR | ADMIN` (owner or `ADMIN`)  
**Output (`200 OK`):** Returns the deleted `Comment` object.

### `PATCH /api/comments/:commentId/moderate`
**Auth:** `ADMIN` only  
**Input:** `{ "status": "APPROVED" | "REJECT" }`  
**Output (`200 OK`):** Returns the moderated `Comment` object.

---

## 5. Bookmarks (`/api/bookmarks`)

### `POST /api/bookmarks/posts/:postId`
**Auth:** `USER | AUTHOR | ADMIN` *(Requires active subscription on premium posts)*  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Bookmark toggled",
  "data": {
    "message": "Bookmark added",
    "action": "added",
    "data": { "id": "uuid", "postId": "uuid", "userId": "uuid" }
  }
}
```
*(When toggled off: `{ "message": "Bookmark removed", "action": "removed" }`.)*

### `GET /api/bookmarks`
**Auth:** `USER | AUTHOR | ADMIN`  
**Query Params:** `page`, `limit`  
**Output (`200 OK`):** Returns `{ meta, data }` with bookmarked posts.

---

## 6. Reactions (`/api/reactions`)

### `POST /api/reactions/posts/:postId`
**Auth:** `USER | AUTHOR | ADMIN` *(Requires active subscription on premium posts)*  
**Input:**
```json
{
  "type": "LIKE"
}
```
*(Enum: `"LIKE" | "DISLIKE"`)*  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Reaction toggled",
  "data": {
    "message": "Reaction added",
    "action": "added",
    "data": { "id": "uuid", "postId": "uuid", "userId": "uuid", "type": "LIKE" }
  }
}
```
*(Returns `action: "updated"` when changing type, or `action: "removed"` when toggling the same type off.)*

---

## 7. Subscription (`/api/subscription`)

### `POST /api/subscription/create-checkout-session`
**Auth:** `USER | AUTHOR | ADMIN`  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Checkout session completed successfully!",
  "data": {
    "paymentUrl": "https://checkout.stripe.com/..."
  }
}
```

### `GET /api/subscription/subscription-status`
**Auth:** `USER | AUTHOR | ADMIN`  
**Output (`200 OK`):**
```json
{
  "success": true,
  "message": "Subscription status retrieves successfully!",
  "data": {
    "status": "ACTIVE",
    "isSubscribed": true,
    "currentPeriodEnd": "2027-01-23T00:00:00.000Z"
  }
}
```

### `POST /api/subscription/cancel`
**Auth:** `USER | AUTHOR | ADMIN`  
**Output (`200 OK`):** Returns the canceled Stripe subscription object.

### `POST /api/subscription/webhook`
**Auth:** Stripe `stripe-signature` header + raw JSON `Buffer` body  
**Output (`200 OK`):** `{ "success": true, "message": "Webhook triggered successfully!" }`

---

## 8. Premium Content (`/api/premium`)

### `GET /api/premium`
**Auth:** `USER | AUTHOR | ADMIN` + active subscription (`subscriptionGuard`)  
**Output (`200 OK`):** Returns all posts where `isPremium: true`.
