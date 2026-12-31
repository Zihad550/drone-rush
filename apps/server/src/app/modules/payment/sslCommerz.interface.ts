export interface ISSLValidation {
  status: string;
  tran_id?: string;
  amount?: string;
  currency_type?: string;
}

export interface ISSLCommerz {
  amount: number;
  transactionId: string;
  name: string;
  email: string;
  phoneNumber: string;
  address: string;
}
