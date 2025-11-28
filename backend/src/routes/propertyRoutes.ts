import { Router } from 'express';
import * as Controller from '../controllers/propertyController';
import { requireUser, requireAdmin } from '../middlewares/auth';

// Validate controller exports to avoid "Route.get() requires a callback function but got undefined"
const requiredHandlers = ['getAll','getById','createProperty','updateProperty','deleteProperty','approveProperty','rejectProperty'];
const missing = requiredHandlers.filter(h => typeof (Controller as any)[h] !== 'function');
if (missing.length) {
  console.error('Missing controller handlers:', missing.join(', '));
  throw new Error('Missing controller handlers: ' + missing.join(', '));
}

const router = Router();

// Fail-fast assertion: ensure controller exports and expected auth middlewares are functions
(() => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const _propertyCtrl = require("../controllers/propertyController");
    const badCtrl: string[] = [];
    Object.keys(_propertyCtrl).forEach((k) => {
      if (typeof _propertyCtrl[k] !== "function") badCtrl.push(`${k}:${typeof _propertyCtrl[k]}`);
    });

    // check auth middlewares that routes commonly expect
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const _auth = require("../middlewares/auth");
    const expectedAuth = ["requireUser", "requireAdmin", "ensureAdmin"];
    const badAuth = expectedAuth.filter((k) => typeof _auth[k] !== "function");

    if (badCtrl.length || badAuth.length) {
      const parts: string[] = [];
      if (badCtrl.length) parts.push(`propertyController exports invalid: ${badCtrl.join(", ")}`);
      if (badAuth.length) parts.push(`auth middlewares missing/invalid: ${badAuth.join(", ")}`);
      throw new Error(`propertyRoutes startup validation failed: ${parts.join("; ")}`);
    }
  } catch (err) {
    // rethrow with context so startup fails fast and reveals the cause
    throw new Error(`propertyRoutes startup validation error: ${err && err.message ? err.message : err}`);
  }
})();

// Route to get all properties
router.get('/', Controller.getAll);

// Route to get a property by ID
router.get('/:id', Controller.getById);

// Route to create a new property
router.post('/', requireUser, Controller.createProperty);

// Route to update a property by ID
router.put('/:id', requireUser, Controller.updateProperty);

// Route to delete a property by ID
router.delete('/:id', requireUser, Controller.deleteProperty);

// admin actions
router.post('/:id/approve', requireAdmin, Controller.approveProperty);
router.post('/:id/reject', requireAdmin, Controller.rejectProperty);

export default router;