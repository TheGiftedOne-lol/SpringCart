package com.example.SpringCart.Repo;


import com.example.SpringCart.Modules.Orders;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface OrderRepo extends JpaRepository<Orders,Integer> {
    List<Orders> findByUserid(int userid);
}
