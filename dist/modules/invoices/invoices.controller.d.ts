import { Request, Response, NextFunction } from 'express';
export declare class InvoicesController {
    createInvoice(req: Request, res: Response, next: NextFunction): Promise<void>;
    addInvoiceItem(req: Request, res: Response, next: NextFunction): Promise<void>;
    getPendingInvoices(req: Request, res: Response, next: NextFunction): Promise<void>;
    getInvoices(req: Request, res: Response, next: NextFunction): Promise<void>;
    getInvoiceById(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateInvoice(req: Request, res: Response, next: NextFunction): Promise<void>;
    cancelInvoice(req: Request, res: Response, next: NextFunction): Promise<void>;
    createRefund(req: Request, res: Response, next: NextFunction): Promise<void>;
    updateRefundStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
    getInvoiceRefunds(req: Request, res: Response, next: NextFunction): Promise<void>;
    getAllRefunds(req: Request, res: Response, next: NextFunction): Promise<void>;
    getInvoicePdf(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const invoicesController: InvoicesController;
//# sourceMappingURL=invoices.controller.d.ts.map