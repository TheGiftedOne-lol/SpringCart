package com.example.SpringCart.Repo;

import com.example.SpringCart.Modules.Cart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CartRepo extends JpaRepository<Cart,Integer> {
    Cart findFirstByUserid(int userid);
}
