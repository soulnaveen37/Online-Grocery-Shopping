package com.freshcart;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class FreshcartApplication {

	public static void main(String[] args) {
		SpringApplication.run(FreshcartApplication.class, args);
	}

}
