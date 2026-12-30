@api
Feature: ShopNest wishlist API

  Background:
    Given User has a configured API client

  @smoke @wishlist
  Scenario: Verify GET /wishlist/{sessionId} returns an empty wishlist for a new session (happy_path)
    When User sends a request to the "wishlistGet" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response body field "items" should have "expectedItemCount" entries

  @wishlist
  Scenario: Verify POST /wishlist/{sessionId}/add adds a product (happy_path)
    When User sends a request to the "wishlistAdd" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response body field "items.0.id" should equal "expectedProductId"

  @wishlist
  Scenario: Verify POST /wishlist/{sessionId}/add rejects an unknown product (negative)
    When User sends a request to the "wishlistAdd" endpoint using test data
    Then the response status code should be "expectedStatusCode"
