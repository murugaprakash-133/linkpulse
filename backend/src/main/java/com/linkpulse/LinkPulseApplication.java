package com.linkpulse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@EnableAsync
@SpringBootApplication
public class LinkPulseApplication {
    public static void main(String[] args) {
        SpringApplication.run(LinkPulseApplication.class, args);
    }
}
