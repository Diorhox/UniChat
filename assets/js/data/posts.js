UC.seed.add('posts', [
  {
    "id": "p_1",
    "authorId": "u_dritona",
    "body": "Lost: black Casio calculator. #lostandfound",
    "visibility": "faculty",
    "likes": [
      "u_arta"
    ],
    "createdAt": "2026-12-26T07:00:00.000Z",
    "comments": []
  },
  {
    "id": "p_2",
    "authorId": "u_blerim",
    "body": "Does anyone know if the library stays open until midnight during the exam period?",
    "visibility": "faculty",
    "likes": [],
    "createdAt": "2026-12-26T05:00:00.000Z",
    "comments": [
      {
        "id": "c_1",
        "parentId": null,
        "authorId": "u_secretariat",
        "body": "Yes, until 24:00 on weekdays. Bring your student card.",
        "votes": [
          "u_arta"
        ],
        "createdAt": "2026-12-26T06:00:00.000Z"
      },
      {
        "id": "c_2",
        "parentId": "c_1",
        "authorId": "u_era",
        "body": "Confirmed, I was there yesterday.",
        "votes": [],
        "createdAt": "2026-12-26T06:30:00.000Z"
      }
    ],
    "type": "question"
  }
]);
