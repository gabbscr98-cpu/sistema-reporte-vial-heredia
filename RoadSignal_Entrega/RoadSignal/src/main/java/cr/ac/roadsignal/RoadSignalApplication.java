package cr.ac.roadsignal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class RoadSignalApplication {
    public static void main(String[] args) {
        SpringApplication.run(RoadSignalApplication.class, args);
    }
}

