package com.example.SpringCart.Service;

import com.example.SpringCart.Modules.AppUsers;
import com.example.SpringCart.Repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {
@Autowired
    UserRepo repo;
    public List<AppUsers> allUsers() {
        return repo.findAll();
    }

    public AppUsers RegUsers(AppUsers app) {
        return repo.save(app);
    }

    public AppUsers OneUser(int id) {
        return repo.findById(id).get();
    }
}
