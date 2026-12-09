<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml\Index;

use Magento\Cms\Test\Fixture\Block as BlockFixture;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class FormTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::block';
        $this->uri = 'backend/loki_cms_block/index/form';
    }

    #[DbIsolation(true)]
    #[DataFixture(BlockFixture::class, ['title' => 'Loki form fixture block', 'identifier' => 'loki-form-fixture'], 'block')]
    public function testFormRendersTheFieldsAndButtonsOfCmsBlockForm(): void
    {
        $block = DataFixtureStorageManager::getStorage()->get('block');
        $this->dispatch($this->uri.'/block_id/'.$block->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();
        $this->assertStringContainsString('LokiAdminUiFormComponent', $body);
        $this->assertStringContainsString('Loki form fixture block', $body);
        $this->assertStringContainsString('data-name="identifier"', $body);
        $this->assertStringContainsString('Save &amp; Duplicate', $body);
        $this->assertStringContainsString('/cms/block/delete/block_id/'.$block->getId().'/', $body);
        $this->assertStringContainsString('/cms/block/save/', str_replace('\\/', '/', html_entity_decode($body)));
    }

    public function testNewBlockFormHasNoDeleteButton(): void
    {
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();
        $this->assertStringContainsString('data-name="title"', $body);
        $this->assertStringNotContainsString('Delete Block', $body);
    }

    public function testMissingBlockRedirectsToTheGrid(): void
    {
        $this->dispatch($this->uri.'/block_id/999999');

        $this->assertRedirect($this->stringContains('loki_cms_block/index/index'));
        $this->assertSessionMessages($this->containsEqual('This block no longer exists.'));
    }
}
