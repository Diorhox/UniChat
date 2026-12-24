# Shared data models (JSDoc)
Dev 1 owns these. Propose changes in a PR instead of forking the shape. Ids are strings (`u_arta`, `p_17…`); dates are ISO strings.

```js
/** @typedef {'student'|'professor'|'staff'|'council'|'admin'} Role */

/** @typedef {Object} User
 *  @property {string} id @property {string} name @property {string} email @property {string} password  demo only
 *  @property {Role} role @property {boolean} verified @property {string} faculty @property {string} [program] @property {number} [year]
 *  @property {string} [title]  e.g. "Associate Professor" @property {string} bio
 *  @property {{whoCanMessage:'everyone'|'courses'|'nobody', profileVisibility:'university'|'faculty'|'me', appearInSearch:boolean, readReceipts:boolean}} privacy
 *  @property {{day:string, from:string, to:string, room:string}[]} [officeHours]  shared by profile (Dev 1), professor chat (Dev 2), booking (Dev 4)
 */

/** @typedef {Object} Course
 *  @property {string} id @property {string} code @property {string} name @property {string} professorId @property {number} ects
 *  @property {{day:string, from:string, to:string, room:string}[]} schedule */

/** @typedef {Object} Announcement
 *  @property {string} id @property {string} authorId @property {string} category  exams|enrollment|scholarships|events|course|urgent|general
 *  @property {string} title @property {string} body @property {string[]} audience @property {boolean} pinned @property {boolean} urgent
 *  @property {boolean} requireAck @property {'draft'|'pending'|'published'|'rejected'} status @property {string} createdAt */

/** @typedef {Object} Notification
 *  @property {string} id @property {string} userId @property {'official'|'message'|'group'|'deadline'|'event'|'moderation'|'system'} type
 *  @property {string} title @property {string} [body] @property {string} [target] @property {boolean} read @property {string} createdAt */
```
Add your own typedefs (Post, Conversation, Message, Event…) to this file in the PR that introduces them.
