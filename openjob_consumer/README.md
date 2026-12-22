# OpenJob Consumer

A standalone RabbitMQ consumer for OpenJob application-created notifications. This project has its own `package.json` and runs independently from the OpenJob REST API.

## Responsibilities

- Consume messages from the durable queue `openjob.application.created`.
- Read `application_id` from each message.
- Retrieve application, applicant, job, and company-owner details from the same PostgreSQL database used by OpenJob API.
- Send an email notification to the company owner using SMTP.
- Acknowledge a message only after processing succeeds. Failed processing is negatively acknowledged and requeued.

## Requirements

- Node.js 18 or newer.
- PostgreSQL database shared with OpenJob API.
- RabbitMQ broker shared with OpenJob API.
- SMTP credentials for outgoing notification email.

## Setup

1. Copy `.env.example` to `.env`.
2. Set PostgreSQL credentials to the same database used by OpenJob API.
3. Set RabbitMQ connection values to the same broker used by OpenJob API.
4. Configure SMTP credentials.
5. Install dependencies with `npm install`.
6. Start the consumer with `npm start`.

Run this project from the `openjob_consumer` directory. Do not commit `.env` or `node_modules`.

## Message contract

The API publishes a persistent JSON message to `openjob.application.created`:

```json
{
  "application_id": "123"
}
```

The consumer expects this exact queue name and payload field. Keep the API publisher and this consumer in sync if the message contract changes.
