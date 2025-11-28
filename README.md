# MyProperty Real Estate Website

MyProperty is a full-stack real estate website that allows users to browse, search, and view property listings. The project is structured into two main components: a frontend built with React and a backend powered by Node.js and Express.

## Project Structure

```
MyProperty
├── frontend
│   ├── package.json
│   ├── tsconfig.json
│   ├── public
│   │   └── index.html
│   └── src
│       ├── main.tsx
│       ├── App.tsx
│       ├── components
│       │   └── index.ts
│       ├── pages
│       │   ├── Home.tsx
│       │   ├── Listings.tsx
│       │   └── Property.tsx
│       ├── hooks
│       │   └── useFetch.ts
│       ├── services
│       │   └── api.ts
│       ├── styles
│       │   └── globals.css
│       └── types
│           └── index.ts
├── backend
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── src
│       ├── index.ts
│       ├── config
│       │   └── db.ts
│       ├── controllers
│       │   └── propertyController.ts
│       ├── routes
│       │   └── propertyRoutes.ts
│       ├── models
│       │   └── propertyModel.ts
│       ├── services
│       │   └── propertyService.ts
│       ├── middlewares
│       │   └── auth.ts
│       └── types
│           └── index.ts
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm (Node Package Manager)
- Docker (optional, for containerized setup)

### Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/MyProperty.git
   cd MyProperty
   ```

2. Install dependencies for the frontend:
   ```
   cd frontend
   npm install
   ```

3. Install dependencies for the backend:
   ```
   cd ../backend
   npm install
   ```

### Running the Application

#### Frontend

1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Start the development server:
   ```
   npm start
   ```

#### Backend

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Start the backend server:
   ```
   npm start
   ```

### Docker Setup

To run the application using Docker, ensure you have Docker installed and run:
```
docker-compose up
```

### Features

- User authentication and authorization
- Property listing and detail views
- Search and filter functionality for properties
- Responsive design for mobile and desktop

### Contributing

Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

### License

This project is licensed under the MIT License. See the LICENSE file for details.