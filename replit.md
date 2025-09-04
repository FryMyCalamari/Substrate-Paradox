# Simulation Environment

## Overview

This is a complex biological simulation system that models artificial life forms in a 2D environment with 3D visualization capabilities. The project combines cellular automata (Lenia organisms) and particle-based systems to create evolving digital ecosystems. The application features a React/Three.js frontend for real-time visualization and an Express backend for potential multi-user coordination.

The simulation includes two distinct organism types: Lenia organisms (based on continuous cellular automata) and particle-based organisms (swarm-like entities with spring connections). Both organism types exist in a shared environment with resource distribution, feeding mechanics, reproduction, and evolutionary pressures.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + Three.js**: Primary rendering using React Three Fiber for 3D visualization of the 2D simulation grid
- **Zustand State Management**: Multiple stores handle simulation state, game lifecycle, and audio controls
- **Shader-based Rendering**: Custom WebGL shaders for efficient visualization of organism patterns and environmental data
- **Radix UI Components**: Comprehensive UI component library for control panels and interfaces
- **TailwindCSS**: Utility-first styling with custom design system integration

### Simulation Core
- **Environment System**: 2D grid-based world with terrain types (land/water) and resource distribution (R1/R2)
- **Lenia Organisms**: Continuous cellular automata entities with genetic parameters controlling kernel shapes, growth patterns, and feeding behavior
- **Particle Organisms**: Physics-based swarm entities with spring connections, flocking behaviors, and emergent group dynamics
- **Evolution Mechanics**: Mutation, reproduction thresholds, and survival pressures drive organism adaptation

### Data Management
- **Drizzle ORM**: PostgreSQL integration with type-safe database operations
- **Database Schema**: User management system with extensible schema for potential multi-user features
- **In-Memory Storage**: Fallback storage implementation for development and testing

### Backend Architecture
- **Express.js Server**: RESTful API foundation with middleware for logging and error handling
- **Modular Route System**: Organized endpoint structure with separation of concerns
- **Development Tooling**: Hot module replacement via Vite integration during development

### Build System
- **Vite**: Modern build tool with React plugin, GLSL shader support, and asset handling
- **TypeScript**: Full type safety across client, server, and shared code
- **ESBuild**: Production bundling for server-side code with Node.js targeting

## External Dependencies

### Database & Storage
- **Neon Database**: Serverless PostgreSQL hosting via `@neondatabase/serverless`
- **Drizzle Kit**: Database migrations and schema management
- **PostgreSQL**: Primary database engine (configurable via `DATABASE_URL`)

### Frontend Libraries
- **React Three Fiber**: 3D rendering and WebGL integration
- **React Three Drei**: Extended Three.js helpers and utilities
- **React Three Postprocessing**: Visual effects and rendering pipeline
- **TanStack Query**: Server state management and caching

### UI & Styling
- **Radix UI**: Headless component primitives for accessibility and functionality
- **TailwindCSS**: Utility-first CSS framework with design tokens
- **Lucide React**: Icon library for UI elements
- **Class Variance Authority**: Styled component variants

### Development Tools
- **Replit Vite Plugin**: Development error overlay for Replit environment
- **GLSL Plugin**: Shader file processing and bundling
- **PostCSS**: CSS processing with Autoprefixer

### Runtime & Performance
- **WebAssembly Ready**: Architecture supports future WASM integration for computation-intensive simulation updates
- **GPU Acceleration**: Shader-based rendering reduces CPU load for large organism populations
- **Modular Simulation**: Core simulation logic separated from rendering for potential worker thread migration