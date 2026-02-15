package com.example.SpringCart.Modules;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Entity
public class Products {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String name;
    private String desci;
    private Double price;
    private int stock;
    private String category;

    private String Img_name;
    private String Img_type;
    @Lob
    private byte[] Img_data;
}
