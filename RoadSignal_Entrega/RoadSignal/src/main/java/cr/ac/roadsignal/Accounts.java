package cr.ac.roadsignal;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
class Accounts implements UserDetailsService {
    private final JdbcClient db;
    private final PasswordEncoder passwords;
    Accounts(JdbcClient db, PasswordEncoder passwords) {
        this.db = db;
        this.passwords = passwords;
    }

    static String email(String value) {
        return value.strip().toLowerCase(Locale.ROOT);
    }

    static boolean validPassword(String value) {
        return value.length() >= 12 && value.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    int register(String address, String name, String password) {
        return db.sql("INSERT INTO account(email,name,password_hash,role) VALUES (?,?,?,'CITIZEN') ON CONFLICT DO NOTHING")
                .params(email(address), name.strip(), passwords.encode(password)).update();
    }

    String name(String address) {
        return db.sql("SELECT name FROM account WHERE email=?").param(address).query(String.class).single();
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        return db.sql("SELECT email,password_hash,role FROM account WHERE email=?").param(email(username))
                .query((row, index) -> User.withUsername(row.getString("email"))
                        .password(row.getString("password_hash")).roles(row.getString("role")).build())
                .optional().orElseThrow(() -> new UsernameNotFoundException("Cuenta no encontrada"));
    }

    @Bean
    ApplicationRunner initialAdministrator(@Value("${roadsignal.admin-email}") String address,
                                           @Value("${roadsignal.admin-password}") String password,
                                           @Value("${roadsignal.team-admin-email}") String teamAddress,
                                           @Value("${roadsignal.team-admin-password}") String teamPassword) {
        return args -> {
            if (!teamAddress.isBlank() && email(teamAddress).equals(email(address))) {
                throw new IllegalStateException("TEAM_ADMIN_EMAIL debe ser distinto de ADMIN_EMAIL.");
            }
            ensureAdministrator(address, password, "Gestión municipal", "ADMIN");
            ensureAdministrator(teamAddress, teamPassword, "Administración general", "TEAM_ADMIN");
        };
    }

    private void ensureAdministrator(String address, String password, String name, String variablePrefix) {
        if (address.isBlank() && password.isBlank()) return;
        if (!Portal.validEmail(address) || !validPassword(password)) {
            throw new IllegalStateException("Defina " + variablePrefix + "_EMAIL y una " + variablePrefix
                    + "_PASSWORD válida de al menos 12 caracteres.");
        }
        String addressKey = email(address);
        String role = db.sql("SELECT role FROM account WHERE email=?").param(addressKey).query(String.class).optional().orElse("");
        if ("ADMIN".equals(role)) return;
        if (role.isEmpty()) {
            db.sql("INSERT INTO account(email,name,password_hash,role) VALUES (?,?,?,'ADMIN') ON CONFLICT DO NOTHING")
                    .params(addressKey, name, passwords.encode(password)).update();
            role = db.sql("SELECT role FROM account WHERE email=?").param(addressKey).query(String.class).single();
        }
        if (!"ADMIN".equals(role)) {
            throw new IllegalStateException(variablePrefix + "_EMAIL ya corresponde a una cuenta ciudadana.");
        }
    }
}

