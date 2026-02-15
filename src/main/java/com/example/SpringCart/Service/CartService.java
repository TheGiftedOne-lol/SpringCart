package com.example.SpringCart.Service;

import com.example.SpringCart.Modules.Cart;
import com.example.SpringCart.Repo.CartRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class CartService {
    @Autowired
    CartRepo repo;

    public Cart Update(Cart cart){
        Cart existing = repo.findFirstByUserid(cart.getUserid());
        if (existing != null) {
            cart.setId(existing.getId());
        }
        return repo.save(cart);
    }

    public Cart getl(int userid){
        return repo.findFirstByUserid(userid);
    }

    public void delete(int cartId) {
        repo.deleteById(cartId);
    }
}
