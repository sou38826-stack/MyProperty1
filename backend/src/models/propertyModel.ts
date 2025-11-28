import mongoose, { Document, Schema } from 'mongoose';

export interface IProperty {
  id: string;
  owner_id: string;
  owner_name?: string;
  district: string;
  taluka: string;
  type: string;
  price: number;
  description?: string;
  images?: string[];
  status: 'pending' | 'approved' | 'rejected';
  verified_by_admin?: boolean;
  date_added: string;
}

const PropertySchema: Schema = new Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    location: { type: String, required: true },
    images: { type: [String], required: true },
}, {
    timestamps: true,
});

export default mongoose.model<IProperty>('Property', PropertySchema);