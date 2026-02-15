package com.example.SpringCart.Service;

import com.example.SpringCart.Modules.Products;
import com.example.SpringCart.Repo.ProdRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
public class ProductService {
    @Autowired
    ProdRepo repo;

    public Products Update(Products prod, String role, MultipartFile imagefile) throws IOException {
        if (!role.equals("Admin")) {
            throw new RuntimeException("Only admin can add products");
        } else {
            prod.setImg_name(imagefile.getOriginalFilename());
            prod.setImg_type(imagefile.getContentType());
            prod.setImg_data(imagefile.getBytes());
            return repo.save(prod);
        }
    }

    public Products getProd(int id) {
        return repo.findById(id).orElse(null);
    }

    public Products getP(int id) {
        return repo.findById(id).orElse(null);
    }

    public List<Products> getAllProducts() {
        return repo.findAll();
    }

    public void delP(int id, String role) {
        if (!role.equals("Admin")) {
            throw new RuntimeException("Only admin can delete products");
        } else {
            repo.deleteById(id);
        }
    }
    
    public void reduceStock(int productId, int quantity) {
        Products prod = repo.findById(productId).orElse(null);
        if (prod != null) {
            int newStock = prod.getStock() - quantity;
            if (newStock < 0) newStock = 0;
            prod.setStock(newStock);
            repo.save(prod);
        }
    }
}
