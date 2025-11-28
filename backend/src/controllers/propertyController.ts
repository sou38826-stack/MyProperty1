import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  getAllProperties as getAllProps,
  getPropertyById as getPropById,
  addProperty as addPropService,
  updateProperty as updatePropService,
  deleteProperty as deletePropService,
} from '../services/propertyService';

export const getAll = async (req: Request, res: Response) => {
  try {
    const items = await getAllProps();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load properties' });
  }
};

export const getById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const item = await getPropById(id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load property' });
  }
};

export const createProperty = async (req: Request, res: Response) => {
  try {
    const body = req.body;
    const user = req.user;
    if (!user || !user.id) return res.status(401).json({ error: 'Unauthorized' });

    const prop = {
      id: uuidv4(),
      owner_id: user.id,
      owner_name: body.owner_name || '',
      district: body.district || '',
      taluka: body.taluka || '',
      type: body.type || 'land',
      price: Number(body.price) || 0,
      description: body.description || '',
      images: Array.isArray(body.images) ? body.images : [],
      status: 'pending' as const,
      verified_by_admin: false,
      date_added: new Date().toISOString(),
    };

    const created = await addPropService(prop as any);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create property' });
  }
};

export const updateProperty = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const body = req.body;
    const user = req.user;
    const existing = await getPropById(id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    if (user?.role !== 'admin' && user?.id !== existing.owner_id) return res.status(403).json({ error: 'Forbidden' });

    const updated = await updatePropService(id, body as any);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update property' });
  }
};

export const deleteProperty = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const user = req.user;
    const existing = await getPropById(id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    if (user?.role !== 'admin' && user?.id !== existing.owner_id) return res.status(403).json({ error: 'Forbidden' });

    const ok = await deletePropService(id);
    if (!ok) return res.status(500).json({ error: 'Delete failed' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete property' });
  }
};

export const approveProperty = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const updated = await updatePropService(id, { status: 'approved', verified_by_admin: true } as any);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Approve failed' });
  }
};

export const rejectProperty = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const updated = await updatePropService(id, { status: 'rejected', verified_by_admin: false } as any);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Reject failed' });
  }
};