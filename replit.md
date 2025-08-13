# Replit.md

## Overview

SecureGuard WAF is a comprehensive Web Application Firewall (WAF) built with React, Express.js, and PostgreSQL. The application provides real-time security monitoring, traffic analysis, compliance management, and threat protection for web applications. It features a modern dashboard for managing protected sites, analyzing traffic patterns, and ensuring security compliance with frameworks like OWASP Top 10.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Updates**: WebSocket integration for live security event monitoring
- **Charts**: Chart.js for traffic analytics and metrics visualization

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Real-time Communication**: WebSocket server for broadcasting security events
- **Proxy Functionality**: HTTP proxy middleware for WAF traffic filtering
- **Security Engine**: Custom rule-based security detection system
- **Session Management**: Express sessions with PostgreSQL storage

### Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: Shared schema definitions in `/shared/schema.ts`
- **Key Tables**:
  - `users` - User authentication and authorization
  - `sites` - Protected website configurations
  - `security_rules` - WAF security rules and patterns
  - `traffic_logs` - HTTP request/response logging
  - `attack_events` - Security incident tracking
  - `compliance_frameworks` - Compliance standard definitions
  - `compliance_status` - Site compliance tracking
  - `alerts` - Security alert management

### Security Engine
- **Rule Engine**: Pattern-based threat detection supporting multiple attack types (SQL injection, XSS, CSRF, DDoS)
- **Action Types**: Block, warn, or log suspicious traffic
- **Severity Levels**: Low, medium, high, and critical threat classification
- **Real-time Processing**: Live traffic analysis with configurable security rules

### Project Structure
- `/client` - React frontend application
- `/server` - Express.js backend with API routes and services
- `/shared` - Common TypeScript types and database schema
- Monorepo structure with shared dependencies and unified build process

## External Dependencies

### Database & Storage
- **Neon Database**: Serverless PostgreSQL database hosting
- **Drizzle Kit**: Database migration and schema management tools

### Frontend Libraries
- **Radix UI**: Accessible component primitives for building the UI
- **Tailwind CSS**: Utility-first CSS framework
- **TanStack Query**: Server state management and caching
- **Chart.js**: Data visualization for analytics dashboards
- **Wouter**: Lightweight routing library

### Backend Services
- **WebSocket (ws)**: Real-time bidirectional communication
- **HTTP Proxy Middleware**: Request proxying and traffic interception
- **Express Session**: Session management with PostgreSQL store
- **Zod**: Runtime type validation and schema parsing

### Development Tools
- **Vite**: Frontend build tool and development server
- **TypeScript**: Static type checking across the entire stack
- **ESBuild**: Backend bundling for production builds
- **Replit Integration**: Development environment with runtime error handling and cartographer plugin