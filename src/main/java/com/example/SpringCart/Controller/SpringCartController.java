package com.example.SpringCart.Controller;

import com.example.SpringCart.Modules.*;
import com.example.SpringCart.Service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/SpringCart")
public class SpringCartController {
    @Autowired
    UserService service;
    @Autowired
    ProductService ser;
    @Autowired
    CartService serve;
    @Autowired
    OrdderService ord;
    @Autowired
    PaymentService paym;
    @GetMapping("/ApUsers")
    public List<AppUsers>getUsers(){
        return service.allUsers();
    }
    @GetMapping("/AppUsers/{id}")
    public AppUsers getUser(@PathVariable int id){
        return service.OneUser(id);
    }
    @PostMapping("/Register")
    public AppUsers register(@RequestBody AppUsers app){
        return service.RegUsers(app);
    }
    @PostMapping(value = "/products", consumes = {"multipart/form-data"})
    public Products UpdateProducts(@RequestPart("prod") Products prod, @RequestParam("role") String role , @RequestPart("imagefile") MultipartFile imagefile) throws IOException {
        return ser.Update(prod,role,imagefile);
    }
    @GetMapping("/products")
    public List<Products> getAllProducts(){
        return ser.getAllProducts();
    }
    @GetMapping("/products/{id}")
    public Products getById(@PathVariable int id){
        return ser.getProd(id);
    }
    @GetMapping("/products/{id}/image")
    public ResponseEntity<byte[]> getProductImage(@PathVariable int id){
        Products prod = ser.getProd(id);
        if(prod != null && prod.getImg_data() != null) {
            return ResponseEntity.ok()
                .contentType(MediaType.valueOf(prod.getImg_type()))
                .body(prod.getImg_data());
        }
        return ResponseEntity.notFound().build();
    }
    @PutMapping("/products/{id}")
    public Products get(@PathVariable int id){
        return ser.getP(id);
    }
    @DeleteMapping("/products/{id}")
    public void delete(@PathVariable int id, @RequestParam String role){
        ser.delP(id,role);
    }
    @PostMapping("/cart/add")
    public Cart UpdateCart(@RequestBody Cart cart){
        return serve.Update(cart);
    }
    @GetMapping("/cart/{userid}")
    public Cart getl(@PathVariable int userid){
        return serve.getl(userid);
    }
    @DeleteMapping("/cart/remove/{cartId}")
    public void del(@PathVariable int cartId){
         serve.delete(cartId);
    }
    @PostMapping("/orders/place")
    public Orders place(@RequestBody Orders order){
        return ord.pl(order);
    }
    @GetMapping("/orders/{userid}")
    public List<Orders> prin(@PathVariable int userid){
        return ord.get(userid);
    }
    @GetMapping("orders/admin")
    public List admi(@RequestParam String role){
        return ord.only(role);
    }
    @PostMapping("payments/pay")
    public Payment pay(@RequestBody Payment pays){
        return paym.method(pays);
    }


}
