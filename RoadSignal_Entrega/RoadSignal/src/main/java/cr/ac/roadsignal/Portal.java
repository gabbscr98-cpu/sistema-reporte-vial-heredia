package cr.ac.roadsignal;

import java.util.regex.Pattern;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
class Portal {
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private final Accounts accounts;

    Portal(Accounts accounts) { this.accounts = accounts; }

    static boolean validEmail(String email) {
        return email.strip().length() <= 254 && EMAIL.matcher(email.strip()).matches();
    }

    @GetMapping("/")
    String portal(Authentication user, Model model) {
        model.addAttribute("displayName", accounts.name(user.getName()));
        model.addAttribute("accountEmail",user.getName());
        model.addAttribute("municipal", user.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_ADMIN")));
        return "portal";
    }

    @GetMapping("/login")
    String login() { return "login"; }

    @GetMapping("/practica")
    String practice() { return "practice"; }

    @GetMapping("/registro")
    String form() { return "registro"; }

    @PostMapping("/registro")
    String register(@RequestParam String name, @RequestParam String email, @RequestParam String password, Model model) {
        String cleaned = name.strip();
        if (cleaned.length() < 2 || cleaned.length() > 60 || !validEmail(email) || !Accounts.validPassword(password)) {
            model.addAttribute("error", "Ingresá un nombre, un correo válido y una contraseña de 12 caracteres o más (máximo 72 bytes).");
            return "registro";
        }
        if (accounts.register(email,cleaned,password) == 0) {
            model.addAttribute("error", "Ya hay una cuenta con ese correo.");
            return "registro";
        }
        return "redirect:/login?nueva";
    }
}

