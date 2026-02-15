package com.example.SpringCart.Repo;

import com.example.SpringCart.Modules.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProdRepo extends JpaRepository<Products,Integer> {
}
