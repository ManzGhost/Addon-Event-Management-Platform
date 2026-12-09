package com.eventhub;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexOperations;

@Configuration
public class MongoIndexConfig {
    @Bean ApplicationRunner createIndexes(MongoTemplate mongo) {
        return args -> {
            mongo.indexOps("organizations").ensureIndex(new Index().on("email", Sort.Direction.ASC).unique());
            mongo.indexOps("admins").ensureIndex(new Index().on("email", Sort.Direction.ASC).unique());
            mongo.indexOps("events").ensureIndex(new Index().on("slug", Sort.Direction.ASC).unique());
            mongo.indexOps("events").ensureIndex(new Index().on("organizationId", Sort.Direction.ASC));
            mongo.indexOps("registrationForms").ensureIndex(new Index().on("eventId", Sort.Direction.ASC).unique());
            mongo.indexOps("ticketCategories").ensureIndex(new Index().on("eventId", Sort.Direction.ASC));
            mongo.indexOps("registrations").ensureIndex(new Index().on("registrationId", Sort.Direction.ASC).unique());
            mongo.indexOps("registrations").ensureIndex(new Index().on("eventId", Sort.Direction.ASC).on("registrationDate", Sort.Direction.DESC));
            mongo.indexOps("registrations").ensureIndex(new Index().on("organizationId", Sort.Direction.ASC));
        };
    }
}
