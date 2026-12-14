package com.study_system.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI studySystemOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Digital Teaching System API")
                        .description("一种大学生创新课程数字化教学管理系统 API 文档")
                        .version("1.0.0")
                        .contact(new Contact().name("Digital Teaching System Team")));
    }
}
