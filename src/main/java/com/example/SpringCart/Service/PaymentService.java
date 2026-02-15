package com.example.SpringCart.Service;

import com.example.SpringCart.Modules.Payment;
import com.example.SpringCart.Repo.PaymentRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class PaymentService {
    @Autowired
    PaymentRepo repo;
    
    @Autowired
    OrdderService orderService;

    public Payment method(Payment pays) {
        Payment savedPayment = repo.save(pays);
        if ("Paid".equals(pays.getPaymentStatus())) {
            orderService.updateStatus(pays.getOrderId(), "Paid");
        }
        return savedPayment;
    }
}
