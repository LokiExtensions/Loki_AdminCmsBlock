<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml\Index;

use Magento\Cms\Test\Fixture\Block as BlockFixture;
use Magento\Framework\View\Element\AbstractBlock;
use Magento\Framework\View\LayoutInterface;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class IndexTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::block';
        $this->uri = 'backend/loki_cms_block/index/index';
    }

    #[DbIsolation(true)]
    #[DataFixture(BlockFixture::class, ['title' => 'Loki grid fixture block'], 'page')]
    public function testGridRendersTheRowsAndFeaturesOfCmsBlockListing(): void
    {
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();

        $block = $this->_objectManager->get(LayoutInterface::class)->getBlock('loki_cms_block.grid');
        $this->assertInstanceOf(AbstractBlock::class, $block);
        $this->assertSame('cms_block_listing', $block->getData('ui_component'));
        $this->assertSame('Magento_Cms::block', $block->getData('acl_resource'));

        $this->assertStringContainsString('Loki grid fixture block', $body);
        $this->assertStringContainsString('Add New Block', $body);
        $this->assertStringContainsString('cms/block/massDelete', $body);
        $this->assertStringContainsString('name="namespace" value="cms_block_listing"', $body);
        $this->assertStringContainsString('loki_cms_block/index/form/block_id/', $body);
        $this->assertStringContainsString('cms/block/delete/block_id/', $body);
        $this->assertStringContainsString('cms/block/inlineEdit', $body);
        $this->assertMatchesRegularExpression($this->sortableColumnPattern('title'), $body);
        $this->assertDoesNotMatchRegularExpression($this->sortableColumnPattern('store_id'), $body);
    }

    private function sortableColumnPattern(string $column): string
    {
        $sorter = '@click\.prevent="sortColumn"';
        $name = 'data-column="' . $column . '"';

        return '/(?:' . $name . '[^>]*' . $sorter . '|' . $sorter . '[^>]*' . $name . ')/s';
    }

}
