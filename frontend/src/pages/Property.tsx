import React from 'react';
import { useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import './Property.css';

const Property = () => {
    const { id } = useParams();
    const { data: property, loading, error } = useFetch(`/api/properties/${id}`);

    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error loading property details.</div>;

    return (
        <div className="property-details">
            <h1>{property.title}</h1>
            <img src={property.image} alt={property.title} />
            <p>{property.description}</p>
            <p>Price: ${property.price}</p>
            <p>Location: {property.location}</p>
            <button>Contact Agent</button>
        </div>
    );
};

export default Property;