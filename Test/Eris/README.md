# CMS content properties

These tests dispatch authenticated Magento Admin requests and use the database.
Run them with Magento's **integration** test configuration, never the unit-test
bootstrap or a production database.

## Requirements

- An isolated Magento integration-test installation with this module and its
  dependencies enabled, using a dedicated test database.
- `giorgiosironi/eris:^1.0` installed in the application's development
  dependencies. Composer does not install the `require-dev` packages of a module:

```sh
composer require --dev 'giorgiosironi/eris:^1.0'
```

## Run explicitly

From the Magento root:

```sh
cd dev/tests/integration
php -d memory_limit=-1 ../../../vendor/bin/phpunit -c phpunit.xml \
  ../../../vendor/loki/magento2-admin-cms-block/Test/Eris/ContentPreservationTest.php
```

The property generates 20 cases with Unicode, HTML entities, comments and CMS
directives, saves each one, changes only the title and checks that the stored
content is unchanged. Repeat a reported failure with `ERIS_SEED=<seed>`.

The integration suite targets `Test/Integration` only and **does not discover
`Test/Eris`**, so run this command separately.
