package com.freshcart.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

/** HS256 JWT encoder/decoder built from APP_JWT_SECRET. */
@Configuration
public class JwtConfig {

    public static final String ISSUER = "freshcart";
    private static final Logger log = LoggerFactory.getLogger(JwtConfig.class);
    private static final Profiles DEV_PROFILES = Profiles.of("h2", "dev", "test", "local");

    @Bean
    SecretKey jwtSecretKey(AppProperties props, Environment env) {
        String secret = props.jwt() == null ? null : props.jwt().secret();
        byte[] bytes;
        if (secret == null || secret.isBlank()) {
            if (!env.acceptsProfiles(DEV_PROFILES)) {
                throw new IllegalStateException("APP_JWT_SECRET is not set. Provide a random secret of at least 32 bytes "
                        + "(e.g. `openssl rand -base64 48`).");
            }
            bytes = new byte[48];
            new SecureRandom().nextBytes(bytes);
            log.warn("APP_JWT_SECRET is not set: generated a random signing key for this run. "
                    + "Login sessions will not survive a restart. Set APP_JWT_SECRET for anything beyond local development.");
        } else {
            bytes = secret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) {
                throw new IllegalStateException("APP_JWT_SECRET must be at least 32 bytes long.");
            }
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        return NimbusJwtEncoder.withSecretKey(jwtSecretKey).algorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(jwtSecretKey).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(ISSUER));
        return decoder;
    }
}
