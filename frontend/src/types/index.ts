export interface Property {
    id: string;
    title: string;
    description: string;
    price: number;
    location: string;
    images: string[];
    features: string[];
    createdAt: Date;
    updatedAt: Date;
}

export interface User {
    id: string;
    name: string;
    email: string;
    password: string;
    role: 'buyer' | 'seller' | 'admin';
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
}