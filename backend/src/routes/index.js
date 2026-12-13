import { Router } from 'express';
import { protect, protectCustomer, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/auth.controller.js';
import * as products from '../controllers/product.controller.js';
import * as categories from '../controllers/category.controller.js';
import * as orders from '../controllers/order.controller.js';
import * as users from '../controllers/user.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as inbox from '../controllers/inbox.controller.js';
import * as customer from '../controllers/customer.controller.js';

const ADMIN = ['admin', 'superadmin'];
const adminOnly = [protect, authorize(...ADMIN)];

// ---------------- /api/auth ----------------
export const authRouter = Router();
authRouter.post('/register', authLimiter, validate({ body: S.registerSchema }), auth.register);
authRouter.post('/login', authLimiter, validate({ body: S.loginSchema }), auth.login);
authRouter.post('/refresh', authLimiter, validate({ body: S.refreshSchema }), auth.refresh);
authRouter.post('/logout', protect, auth.logout);
authRouter.get('/me', protect, auth.me);
authRouter.patch('/me', protect, validate({ body: S.updateMeSchema }), auth.updateMe);
authRouter.patch('/change-password', protect, validate({ body: S.changePasswordSchema }), auth.changePassword);

// ---------------- /api/categories ----------------
export const categoryRouter = Router();
categoryRouter.get('/', optionalAuth, categories.listCategories);
categoryRouter.get('/:idOrSlug', optionalAuth, categories.getCategory);
categoryRouter.post('/', ...adminOnly, validate({ body: S.categoryCreateSchema }), categories.createCategory);
categoryRouter.patch('/:id', ...adminOnly, validate({ params: S.idParam, body: S.categoryUpdateSchema }), categories.updateCategory);
categoryRouter.delete('/:id', ...adminOnly, validate({ params: S.idParam }), categories.deleteCategory);

// ---------------- /api/products ----------------
export const productRouter = Router();
productRouter.get('/', optionalAuth, validate({ query: S.productListQuery }), products.listProducts);
productRouter.get('/:idOrSlug', optionalAuth, products.getProduct);
productRouter.post('/', ...adminOnly, validate({ body: S.productCreateSchema }), products.createProduct);
productRouter.patch('/:id', ...adminOnly, validate({ params: S.idParam, body: S.productUpdateSchema }), products.updateProduct);
productRouter.delete('/:id', ...adminOnly, validate({ params: S.idParam }), products.deleteProduct);
productRouter.post('/:id/stock', ...adminOnly, validate({ params: S.idParam, body: S.stockAdjustSchema }), products.adjustStock);
productRouter.get('/:id/stock-movements', ...adminOnly, validate({ params: S.idParam }), products.listStockMovements);

// ---------------- /api/stock-movements ----------------
export const stockRouter = Router();
stockRouter.get('/', ...adminOnly, products.listAllStockMovements);

// ---------------- /api/orders ----------------
export const orderRouter = Router();
orderRouter.use(protect); // every order route needs a logged-in, approved user
orderRouter.post('/', validate({ body: S.orderCreateSchema }), orders.createOrder);
orderRouter.get('/', orders.listOrders);
orderRouter.get('/revenue/daily', authorize(...ADMIN), orders.dailyRevenue);
orderRouter.get('/:id', validate({ params: S.idParam }), orders.getOrder);
orderRouter.get('/:id/invoice', validate({ params: S.idParam }), orders.orderInvoice);
orderRouter.patch('/:id/status', authorize(...ADMIN), validate({ params: S.idParam, body: S.orderStatusSchema }), orders.updateOrderStatus);
orderRouter.patch('/:id/cancel', validate({ params: S.idParam }), orders.cancelOrder);

// ---------------- /api/users (admin) ----------------
export const userRouter = Router();
userRouter.use(...adminOnly);
userRouter.get('/', users.listUsers);
userRouter.post('/', validate({ body: S.userCreateSchema }), users.createUser);
userRouter.get('/:id', validate({ params: S.idParam }), users.getUser);
userRouter.patch('/:id', validate({ params: S.idParam, body: S.userUpdateSchema }), users.updateUser);
userRouter.patch('/:id/status', validate({ params: S.idParam, body: S.userStatusSchema }), users.updateUserStatus);
userRouter.delete('/:id', validate({ params: S.idParam }), users.deleteUser);

// ---------------- /api/dashboard (admin) ----------------
export const dashboardRouter = Router();
dashboardRouter.use(...adminOnly);
dashboardRouter.get('/stats', dashboard.getStats);
dashboardRouter.get('/low-stock', dashboard.getLowStock);

// ---------------- /api/contact ----------------
export const contactRouter = Router();
contactRouter.post('/', authLimiter, validate({ body: S.contactSchema }), inbox.createMessage);
contactRouter.get('/', ...adminOnly, inbox.listMessages);
contactRouter.patch('/:id', ...adminOnly, validate({ params: S.idParam, body: S.messageStatusSchema }), inbox.updateMessage);
contactRouter.delete('/:id', ...adminOnly, validate({ params: S.idParam }), inbox.deleteMessage);

// ---------------- /api/newsletter ----------------
export const newsletterRouter = Router();
newsletterRouter.post('/', authLimiter, validate({ body: S.subscribeSchema }), inbox.subscribe);
newsletterRouter.get('/', ...adminOnly, inbox.listSubscribers);
newsletterRouter.delete('/:id', ...adminOnly, validate({ params: S.idParam }), inbox.deleteSubscriber);

// ---------------- /api/customer (shoppers) ----------------
export const customerRouter = Router();
customerRouter.post('/register', authLimiter, validate({ body: S.customerRegisterSchema }), customer.register);
customerRouter.post('/login', authLimiter, validate({ body: S.loginSchema }), customer.login);
customerRouter.post('/refresh', authLimiter, validate({ body: S.refreshSchema }), customer.refresh);
customerRouter.use(protectCustomer); // everything below needs a signed-in, active customer
customerRouter.post('/logout', customer.logout);
customerRouter.get('/me', customer.me);
customerRouter.patch('/me', validate({ body: S.customerUpdateSchema }), customer.updateMe);
customerRouter.patch('/change-password', validate({ body: S.changePasswordSchema }), customer.changePassword);
customerRouter.get('/summary', customer.summary);
customerRouter.post('/orders', validate({ body: S.checkoutSchema }), customer.checkout);
customerRouter.get('/orders', customer.listMyOrders);
customerRouter.get('/orders/:id', validate({ params: S.idParam }), customer.getMyOrder);
customerRouter.patch('/orders/:id/cancel', validate({ params: S.idParam }), customer.cancelMyOrder);
customerRouter.get('/orders/:id/invoice', validate({ params: S.idParam }), customer.myInvoice);

// ---------------- /api/customers (admin view of shoppers) ----------------
export const customersAdminRouter = Router();
customersAdminRouter.use(...adminOnly);
customersAdminRouter.get('/', customer.listCustomers);
customersAdminRouter.get('/:id', validate({ params: S.idParam }), customer.getCustomer);
customersAdminRouter.patch('/:id/status', validate({ params: S.idParam, body: S.customerStatusSchema }), customer.updateCustomerStatus);

// ---------------- /api/pincode ----------------
export const pincodeRouter = Router();
pincodeRouter.get('/:pin', validate({ params: S.pincodeParam }), customer.pincode);
