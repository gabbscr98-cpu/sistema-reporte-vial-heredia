package cr.ac.roadsignal;

import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import jakarta.servlet.http.HttpServletResponse;

@Configuration
class Security {
    @Bean
    PasswordEncoder passwords() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(rules -> rules
                .requestMatchers("/login","/registro","/acceso.css","/heredia-dusk.webp","/road-*.jpg","/webjars/**","/error").permitAll()
                .requestMatchers(HttpMethod.PATCH,"/api/reports").hasRole("ADMIN")
                .anyRequest().authenticated())
            .formLogin(form -> form.loginPage("/login").defaultSuccessUrl("/",false))
            .logout(logout -> logout.logoutSuccessUrl("/login?salida"))
            .exceptionHandling(errors -> errors.defaultAuthenticationEntryPointFor(
                    (request,response,error) -> response.sendError(HttpServletResponse.SC_UNAUTHORIZED),
                    request -> request.getServletPath().startsWith("/api/")));
        return http.build();
    }
}

