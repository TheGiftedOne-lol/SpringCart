package com.example.SpringCart.Service;

import com.example.SpringCart.Modules.Cart;
import com.example.SpringCart.Modules.CartItems;
import com.example.SpringCart.Modules.Orders;
import com.example.SpringCart.Repo.OrderRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

@Service
public class OrdderService {
    @Autowired
    OrderRepo repo;
    
    @Autowired
    CartService cartService;
    
    @Autowired
    ProductService productService;

    public Orders pl(Orders order){
        // When placing an order, we need to reduce stock for items in the user's cart
        Cart cart = cartService.getl(order.getUserid());
        if (cart != null && cart.getItems() != null) {
            for (CartItems item : cart.getItems()) {
                productService.reduceStock(item.getProductId(), item.getQuantity());
            }
        }
        return repo.save(order);
    }

    public List<Orders> get(int userid) {
        return repo.findByUserid(userid);
    }
    
    public void updateStatus(int orderId, String status) {
        Orders order = repo.findById(orderId).orElse(null);
        if (order != null) {
            order.setOrderStatus(status);
            repo.save(order);
        }
    }

    public List only(String role) {
        if(!"Admin".equals(role)){
            System.out.println("ONLY ADMIN CAN SEE ALL THE ORDERS LIST");
            return Collections.emptyList();
        }
        else{
            return repo.findAll();
        }
    }}
