/**
 * Demo shoppers, shared by the full seed and the additive `npm run seed:customers`.
 * `address` is not stored on the customer — the seed uses it for their online orders.
 */
export const DEMO_CUSTOMERS = [
  {
    name: 'Aarav Shah', email: 'customer@mstore.dev', password: 'Customer@123', phone: '+91 9820012345',
    address: { fullName: 'Aarav Shah', phone: '+91 9820012345', line1: 'Flat 402, Sea Breeze Apartments, Carter Road', line2: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' },
  },
  {
    name: 'Meera Nair', email: 'meera.nair@example.com', password: 'Customer@123', phone: '+91 9845012345',
    address: { fullName: 'Meera Nair', phone: '+91 9845012345', line1: 'No. 18, 4th Cross, HAL 2nd Stage', line2: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038' },
  },
  {
    name: 'Rohan Gupta', email: 'rohan.gupta@example.com', password: 'Customer@123', phone: '+91 9810012345',
    address: { fullName: 'Rohan Gupta', phone: '+91 9810012345', line1: 'B-27, Lajpat Nagar II', landmark: 'Central Market', city: 'New Delhi', state: 'Delhi', pincode: '110024' },
  },
];
