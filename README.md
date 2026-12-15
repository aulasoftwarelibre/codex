# Codex: Library Management System

## Overview

Codex is a library management system designed for the Free Software Club of the University of Córdoba. Built with a modern stack including Next.js, Prisma, and Better Auth, this project aims to streamline the management of library resources while ensuring a user-friendly experience.

## Features

- **User Authentication**: Secure login through email links.
- **Database Management**: Utilizing Prisma for efficient data handling.
- **Email Integration**: Email services for authentication and notifications.

## Getting Started

### Prerequisites

- Docker and Docker Compose
- [mise](https://mise.jdx.dev) (installs Node.js and pnpm)
- A PostgreSQL server (can be set up using Docker)

### Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/aulasoftwarelibre/codex.git
   cd codex
   ```

2. **Environment Configuration**

   The development settings in `.env` work as they are. To change any of them, copy the file and edit the copy:

   ```bash
   cp .env .env.local
   ```

    - `ADMIN_EMAILS`: Comma-separated emails that become admins when they sign in.
    - `BETTER_AUTH_SECRET`: A secret key for the sessions.
    - `BETTER_AUTH_URL`: Public address of Codex.
    - `DATABASE_URL`: URL for your PostgreSQL database.
    - `MAILER_DSN`: SMTP server details.
    - `MAIL_FROM`: The email address to send mails from.
    - `MAILER_SECRET`: A secret key for the mailer.
    - `MAILER_URL`: URL for the mailer API.
    - `WEBMAIL_URL`: URL for the webmail service.
    - `GOOGLE_BOOKS_API_KEY` (optional): Google Books API key. Without it, Google Books is skipped when looking up a book by ISBN.

3. **Docker Setup**

   Use the provided `docker-compose.yaml` to set up the necessary services:

   ```bash
   docker compose up -d
   ```

   This will start the necessary services:
    - SMTP server for email handling.
    - PostgreSQL database.

4. **Running the Application**

   After setting up the environment, start the Codex application:

   ```bash
   mise install
   pnpm install
   pnpm run dev
   ```

   Visit `http://localhost:3000` to access the application.

## Production

The [installation guide](docs/instalacion.md) (in Spanish) goes from an empty database to the first admin signed in, on a Rancher cluster.

## License

This project is licensed under the [EUPL 1.2](LICENSE.md).

